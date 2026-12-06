let mydata = {};
let prepdata = {};

// ---------- Параметры получения ссылки на реестр ----------

// Вкладка портала, с которой работает расширение
const PORTAL_HOST = 'lk-new.sfr.gov.ru';
// API портала, отдающий сформированный реестр по uuid файла
const REGISTRY_LOAD_URL = 'https://lk-new.sfr.gov.ru/da/api/sk/api/store/load?fileGuid=';
// Ключ datasource в Redux-хранилище портала, где лежит fileCsvUuid
const REGISTRY_DATASOURCE_KEY = 'regpay-onmsz_pr_onmsz_card_paymentRegister';
// Как часто опрашиваем стейт страницы и сколько ждём ссылку
const REGISTRY_POLL_INTERVAL = 500;
const REGISTRY_WAIT_TIMEOUT = 15000;

// ---------- Кодировка windows-1251 ----------

const cp1251Specials = {
  0x0401: 0xA8, // Ё
  0x0451: 0xB8, // ё
  0x2018: 0x91, // '
  0x2019: 0x92, // '
  0x201C: 0x93, // "
  0x201D: 0x94, // "
  0x2013: 0x96, // –
  0x2014: 0x97, // —
  0x00AB: 0xAB, // «
  0x00BB: 0xBB, // »
  0x2116: 0xB9, // №
  0x2026: 0x85, // …
  0x00B7: 0xB7, // ·
  0x00A0: 0xA0  // неразрывный пробел
};

// Переводит строку в массив байтов windows-1251.
// Blob и TextEncoder умеют только UTF-8, поэтому кодируем вручную.
function encodeWindows1251(str) {
  const bytes = [];
  for (const ch of String(str)) {
    const code = ch.codePointAt(0);
    if (code < 0x80) {
      // латиница, цифры, знаки — как есть (ASCII)
      bytes.push(code);
    } else if (code >= 0x0410 && code <= 0x044F) {
      // А-Я, а-я — прямое соответствие Unicode 0x0410-0x044F -> байты 0xC0-0xFF
      bytes.push(code - 0x0410 + 0xC0);
    } else if (cp1251Specials[code] !== undefined) {
      bytes.push(cp1251Specials[code]);
    } else {
      bytes.push(0x3F); // '?'
      console.warn(`Символ «${ch}» отсутствует в windows-1251 и заменён на ?`);
    }
  }
  return new Uint8Array(bytes);
}

// Приводит дату к формату 31122026 (ДДММГГГГ).
function normalizeRegDate(date) {
  if (!date) return date;
  const s = String(date).replaceAll('-', '');
  // 20261231 -> 31122026
  if (/^\d{8}$/.test(s)) {
    return s.slice(6, 8) + s.slice(4, 6) + s.slice(0, 4);
  }
  return s;
}

// ---------- fileCsvUuid из Redux-хранилища страницы ----------

// ВАЖНО: функция выполняется в MAIN-мире страницы (world: 'MAIN').
// Только там доступны React-fiber и Redux-store портала: в изолированном мире
// расширения у DOM-узлов свои обёртки и __reactFiber$ не виден.
// Функция должна быть самодостаточной — она сериализуется и уходит в executeScript.
function readFileCsvUuidFromStore(datasourceKey) {
  const CACHE_KEY = '__gisecpReduxStores__';
  const RESCAN_INTERVAL = 5000;

  const cache = window[CACHE_KEY] || (window[CACHE_KEY] = { stores: [], scannedAt: 0 });

  const pickUuid = () => {
    for (const store of cache.stores) {
      try {
        const uuid = store.getState()?.models?.datasource?.[datasourceKey]?.[0]?.fileCsvUuid;
        if (uuid !== undefined && uuid !== null && uuid !== '') return uuid;
      } catch (err) {
        // стор мог быть пересоздан при навигации — просто пропускаем его
      }
    }
    return null;
  };

  // Быстрый путь: store уже найден ранее (кэш живёт в window страницы),
  // поэтому повторные опросы не перебирают весь DOM.
  const cachedUuid = pickUuid();
  if (cachedUuid) return cachedUuid;

  const needScan = !cache.stores.length || Date.now() - cache.scannedAt > RESCAN_INTERVAL;
  if (!needScan) return null;

  // Полный обход React-дерева: ищем store в props и в контекстах fiber-узлов
  const found = new Set();

  for (const el of document.querySelectorAll('*')) {
    const fiberKey = Object.keys(el).find(k => k.startsWith('__reactFiber$'));

    if (!fiberKey) continue;

    let fiber = el[fiberKey];

    while (fiber) {
      const props = fiber.memoizedProps;

      if (props?.store?.getState) {
        found.add(props.store);
      }

      let context = fiber.dependencies?.firstContext;

      while (context) {
        const value = context.memoizedValue;

        if (value?.store?.getState) {
          found.add(value.store);
        }

        context = context.next;
      }

      fiber = fiber.return;
    }
  }

  cache.stores = [...found];
  cache.scannedAt = Date.now();

  if (!cache.stores.length) {
    console.warn('Redux Store не найден');
    return null;
  }

  return pickUuid();
}

// Возвращает fileCsvUuid из стейта вкладки (или null, если его ещё нет)
async function readFileCsvUuid(tabId) {
  try {
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId },
      world: 'MAIN',
      func: readFileCsvUuidFromStore,
      args: [REGISTRY_DATASOURCE_KEY]
    });

    return injection?.result || null;
  } catch (err) {
    console.warn('Не удалось прочитать fileCsvUuid со страницы:', err);
    return null;
  }
}

function buildRegistryUrl(fileUuid) {
  return REGISTRY_LOAD_URL + encodeURIComponent(fileUuid);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Ждём появления fileCsvUuid в стейте страницы (портал формирует файл не сразу)
async function waitForRegistryUuid(tabId, timeout = REGISTRY_WAIT_TIMEOUT) {
  const deadline = Date.now() + timeout;

  do {
    const fileUuid = await readFileCsvUuid(tabId);

    if (fileUuid) {
      console.log('fileCsvUuid:', fileUuid);
      return fileUuid;
    }

    await sleep(REGISTRY_POLL_INTERVAL);
  } while (Date.now() < deadline);

  throw new Error('Ссылка на реестр не получена вовремя');
}

async function loadCsvFromUrl(url) {
  const response = await fetch(url, { credentials: 'include' });
  if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
  }
  const blob = await response.blob();

  // Оборачиваем blob в File, чтобы код был неотличим от чтения с диска
  const file = new File([blob], 'registry.csv', { type: 'text/csv' });

  return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => resolve(e.target.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file, 'cp1251');
  });
}

function collectFileURL() {
  const buttons = document.querySelectorAll('button, [role="button"]');
  for (const button of buttons) {
    const text = (button.textContent || '').trim();
    if (text.includes('Скачать реестр в CSV')) {
      button.click();
      console.log('Кнопка для скачивания CSV нажата');
      return;
    }
  }
  throw new Error('Кнопка «Скачать реестр в CSV» не найдена на странице');
}

// ---------- Автозапуск при открытии popup ----------

async function loadRegistry() {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];

    if (!tab || !tab.url || !tab.url.includes(PORTAL_HOST)) {
      alert('Откройте вкладку с lk-new.sfr.gov.ru и повторите');
      return;
    }

    // Ссылку берём только из Redux-стейта страницы: fileCsvUuid лежит
    // в models.datasource.<ключ реестра>[0].
    let fileUuid = await readFileCsvUuid(tab.id);

    if (fileUuid) {
      console.log('fileCsvUuid найден в стейте страницы:', fileUuid);
    } else {
      // Реестр ещё не сформирован — просим портал сформировать его
      // и ждём, пока fileCsvUuid появится в стейте.
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: collectFileURL
      });

      fileUuid = await waitForRegistryUuid(tab.id);
    }

    const url = buildRegistryUrl(fileUuid);
    console.log('Ссылка на реестр:', url);

    const csv = await loadCsvFromUrl(url);
    const data = processCSV(csv);
    mydata = data;
    await generateEntries(data);
    console.log('Все записи сгенерированы из CSV по ссылке');
  } catch (err) {
    console.error('Не удалось получить реестр:', err);
    alert('Не удалось получить реестр: ' + err.message);
  }
}

// Запускаем загрузку реестра сразу при открытии popup
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', loadRegistry);
} else {
  loadRegistry();
}

document.getElementById('list-tab').addEventListener('click', openTab)
document.getElementById('options-tab').addEventListener('click', openTab)

document.getElementById(document.getElementsByClassName("default-open-tab")[0].name).style.display = 'block';

//tabs
function openTab(tabelement) {
    // Declare all variables
    let tabcontent, tablinks;

    // Get all elements with class="tabcontent" and hide them
    tabcontent = document.getElementsByClassName("tabcontent");
    for (let i = 0; i < tabcontent.length; i++) {
        tabcontent[i].style.display = "none";
    }

    // Get all elements with class="tablinks" and remove the class "active"
    tablinks = document.getElementsByClassName("tablinks");
    for (let i = 0; i < tablinks.length; i++) {
      tablinks[i].className = tablinks[i].className.replace(" active", "");
    }
    
    // Show the current tab, and add an "active" class to the button that opened the tab
    document.getElementById(tabelement.target.name).style.display = "block";
    tabelement.currentTarget.className += " active";
} 

// document.getElementById('get-items-list').addEventListener('change', event => {
//   const files = event.target.files;

//   if (!files || files.length === 0) {
//     console.warn('Файл не выбран');
//     return;
//   }

//   const file = files[0];

//   if (!file.type.startsWith('text/')) {
//     console.error('Пожалуйста, выберите текстовый файл');
//     return;
//   }

//   const reader = new FileReader();

//   // <-- делаем функцию async
//   reader.onload = async function(e) {
//     try {
//       const csv = e.target.result;
//       const data = processCSV(csv); // лучше объявлять через const/let
//       mydata = data;

//       // теперь await работает
//       await generateEntries(data);
//       console.log('Все записи сгенерированы');
//     } catch (err) {
//       console.error('Ошибка при генерации записей:', err);
//     }
//   }

//   reader.onerror = function() {
//     console.error('Ошибка чтения файла:', reader.error);
//   }

//   reader.readAsText(file, 'cp1251');
// });



function processCSV(csv) {
    const rows = csv.split('\n');
    const headers = rows[0].split(';');
    const arrayOfObjects = rows.slice(1).map(row => {
        const values = row.split(';');
        const obj = {};
        headers.forEach((header, index) => {
            obj[header] = values[index];
        });
        return obj;
      }); 
      console.log(arrayOfObjects);
      console.log('Количество строк ' + arrayOfObjects.length);
    return arrayOfObjects;
}

async function generateData(rawData, stringNumber){
    const bankName = await getBankNameFromBICByApi(rawData.BIC).catch(() => 'Неизвестно');
    const data = {
        stringNumber: stringNumber,
        name: `${rawData.surname} ${rawData.name} ${rawData.patronymic}`,
        snils: `${rawData.snils.substring(0, 3)}-${rawData.snils.substring(3, 6)}-${rawData.snils.substring(6, 9)} ${rawData.snils.substring(9)}`,
        bank: bankName,
        accountType: 'Счет',
        accountNumber: rawData.accountNumber, // а что если будет карта мир, надо проверять, если номер счета пустой смотреть номер карты мир
        incomeCode: '2',
        summ: rawData.summ,
        eventType: rawData.eventTypeCode,
    }
    return data;
}

function getBankNameFromBICByApi(BIC) {
  const apiUrl = `https://bik-info.ru/api.html?type=json&bik=${BIC}`;

  return fetch(apiUrl)                     // <-- главное: return здесь
    .then(response => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.json();
    })
    .then(data => data.name)               // возвращаем имя банка дальше по цепочке
    .catch(error => {
      console.error('Error:', error);
      throw error;                         // пробрасываем ошибку, чтобы её могли обработать снаружи
    });
}

// Генерируем запись на основе скачаного реестра
async function generateEntries(data) {
  const container = document.getElementById('content-wrapper');

  container.innerHTML = '';

  // Вспомогательная функция для создания одного блока (без await)
  function createEntry(entryData) {
    const label = document.createElement('label');
    const div = document.createElement('div');
    div.className = 'content';
    div.id = `${entryData.stringNumber}`

    // Чекбокс
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'entry-checker';
    checkbox.checked = false;

    const entry = document.createElement('div');
    entry.className = 'entry';

    function createField(className, content) {
      const el = document.createElement('div');
      el.className = className;
      el.textContent = content || '';
      return el;
    }

    // Поля
    const nameEl = createField('entry__name', entryData.name || '');
    const snilsEl = createField('entry__snils', entryData.snils || '');
    const bankEl = createField('entry__bank', entryData.bank || '');

    const accountTypeEl = createField('account-type', entryData.accountType || '');
    const accountNumberEl = createField('account-number', entryData.accountNumber || '');
    const accountWrapper = document.createElement('div');
    accountWrapper.className = 'entry__account';
    accountWrapper.appendChild(accountTypeEl);
    accountWrapper.appendChild(accountNumberEl);

    // Select с кодами дохода
    const incomeCodeWrapper = document.createElement('div');
    incomeCodeWrapper.className = 'entry__income-code';

    const span = document.createElement('span');
    span.textContent = 'Код вида дохода';

    const select = document.createElement('select');
    select.className = 'income-code';

    const options = [
      {
        value: '1',
        text: '1',
        title: 'Код 1 — выплаты, с которых можно удерживать долги по исполнительным документам с учётом ограничений (ст. 99 ФЗ №229). Зарплата, премии, отпускные, больничные, ГПД, авторские гонорары, дивиденды.',
        description: 'Код 1 — выплаты, с которых можно удерживать долги по исполнительным документам с учётом ограничений (ст. 99 ФЗ №229). Зарплата, премии, отпускные, больничные, ГПД, авторские гонорары, дивиденды.'
      },
      {
        value: '2',
        text: '2',
        title: 'Код 2 — периодические выплаты, с которых нельзя удерживать суммы по исполнительным документам. Алименты, детские пособия, компенсации за изнашивание инструмента.',
        description: 'Код 2 — периодические выплаты, с которых нельзя удерживать суммы по исполнительным документам. Алименты, детские пособия, компенсации за изнашивание инструмента.'
      },
      {
        value: '3',
        text: '3',
        title: 'Код 3 — периодические выплаты, с которых можно удерживать только алименты на детей и возмещение вреда в связи со смертью кормильца. Ежемесячное возмещение вреда здоровью.',
        description: 'Код 3 — периодические выплаты, с которых можно удерживать только алименты на детей и возмещение вреда в связи со смертью кормильца. Ежемесячное возмещение вреда здоровью.'
      },
      {
        value: '4',
        text: '4',
        title: 'Код 4 — разовые выплаты, с которых нельзя ничего удерживать. Материальная помощь при рождении ребёнка, суточные, путёвки.',
        description: 'Код 4 — разовые выплаты, с которых нельзя ничего удерживать. Материальная помощь при рождении ребёнка, суточные, путёвки.'
      },
      {
        value: '5',
        text: '5',
        title: 'Код 5 — разовые выплаты, с которых можно удерживать только алименты детям и возмещение вреда из‑за смерти кормильца. Разовая выплата в возмещение вреда здоровью.',
        description: 'Код 5 — разовые выплаты, с которых можно удерживать только алименты детям и возмещение вреда из‑за смерти кормильца. Разовая выплата в возмещение вреда здоровью.'
      }
    ];

    options.forEach(opt => {
      const option = document.createElement('option');
      option.value = opt.value;
      option.textContent = opt.text;
      option.title = opt.title;
      option.dataset.description = opt.description;
      if (opt.value === entryData.incomeCode) option.selected = true;
      select.appendChild(option);
    });

    incomeCodeWrapper.appendChild(span);
    incomeCodeWrapper.appendChild(select);

    const summEl = createField('entry__summ', `Сумма выплаты: ${entryData.summ}` || '');
    const eventType = createField('entry__event-type', `Код события: ${entryData.eventType}` || '');

    // Сборка entry
    entry.appendChild(nameEl);
    entry.appendChild(snilsEl);
    entry.appendChild(bankEl);
    entry.appendChild(accountWrapper);
    entry.appendChild(incomeCodeWrapper);
    entry.appendChild(summEl);
    entry.appendChild(eventType);

    div.appendChild(checkbox);
    div.appendChild(entry);
    label.appendChild(div);
    return label;
  }

  // ГЛАВНОЕ: делаем запросы параллельно, потом рендерим
  try {
    // Если data — массив, используем map. Если объект — Object.values(data)
    const preparedItems = await Promise.all(
      data.map((raw, stringNumber) => generateData(raw, stringNumber+1))
    );

    prepdata = preparedItems;

    preparedItems.forEach(item => {
      const entry = createEntry(item);
      container.appendChild(entry);
    });
  } catch (err) {
    console.error('Ошибка при генерации записей:', err);
  }
}

async function saveTextToFile() {
  const filename = await generateFileName();

  const content = await generateVTBTextData();

  // Кодируем в windows-1251 вручную: Blob не умеет эту кодировку
  const blob = new Blob([encodeWindows1251(content)], { type: 'text/plain;charset=windows-1251' });

  // Создаём URL для этого Blob
  const url = URL.createObjectURL(blob);

  // Создаём ссылку, чтобы инициировать скачивание
  const link = document.createElement('a');
  link.href = url;
  link.download = filename; // Задаём имя файла

  // Имитируем клик по ссылке
  document.body.appendChild(link);
  link.click();

  // Важно: после использования нужно освободить URL, чтобы избежать утечек памяти
  URL.revokeObjectURL(url);
  document.body.removeChild(link);
}

async function generateFileName() {
  const orgCode = await chrome.storage.local.get('orgCode');
  const regDate = await chrome.storage.session.get('regDate');
  const regNumber = await chrome.storage.local.get('regNumber');
  const additionalRegNumber = await chrome.storage.local.get('additionalRegNumber');
  return `Z_${orgCode.orgCode}_${normalizeRegDate(regDate.regDate)}_${regNumber.regNumber}_${additionalRegNumber.additionalRegNumber}.txt`
}

async function generateStartString() {
  const [regDateRes, regNumberRes, orgNameRes] = await Promise.all([
    chrome.storage.session.get('regDate'),
    chrome.storage.local.get('regNumber'),
    chrome.storage.local.get('orgName')
  ]);

  const regDate = normalizeRegDate(regDateRes.regDate);
  const regNumber = regNumberRes.regNumber;
  const orgName = orgNameRes.orgName;

  return `START;${regDate};${regNumber};CREDIT;${orgName}`;
}

async function generateEndString() {
  const checkedIds = getCheckedId();
  let sum = 0.00;

  for (const id of checkedIds) {
    // mydata — это массив, поэтому обращаемся по индексу, а не по ID
    const index = parseInt(id, 10);
    if (mydata[index] && typeof parseFloat(mydata[index].summ) === 'number') {
      sum += parseFloat(mydata[index].summ);
    }
  }

  return `END;${checkedIds.length};${sum.toFixed(2)};RUR`;
}

async function generateEntryString(raw, prepared) {
  // raw — из mydata, prepared — из prepdata
  const accountNumber = raw.accountNumber;
  const summ = raw.summ;
  const name = prepared.name;
  const snils = prepared.snils;
  const incomeCode = prepared.incomeCode;

  return `${accountNumber};${summ};${name};${snils};${incomeCode};;1`;
}

function getCheckedId() {
  const container = document.querySelector('div#content-wrapper');
  const checkedIds = Array.from(
    container.querySelectorAll('input[type="checkbox"]:checked')
  ).map(el => el.parentElement.id);
  return checkedIds;
}

async function generateVTBTextData() {
  const checkedIds = getCheckedId();
  let content = '';
  content += (await generateStartString()) + '\n';
  for (const id of checkedIds) {
      const index = parseInt(id, 10)-1;
      const raw = mydata[index];
      const prepared = prepdata[index];

      if (!raw || !prepared) continue;

      const line = await generateEntryString(raw, prepared);
      content += line + '\n';
  }

  content += await generateEndString();
  return content;
}

document.getElementById('download-register').addEventListener('click', async () => {
  try {
    await saveTextToFile();
  } catch (err) {
    console.error('Ошибка при скачивании файла:', err);
    alert('Произошла ошибка при формировании файла. Проверьте консоль (F12).');
  }
});
