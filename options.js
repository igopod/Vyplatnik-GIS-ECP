const orgNameInput = document.getElementById('orgName');
const orgCodeInput = document.getElementById('orgCode');
const regNumberInput = document.getElementById('regNumber');
const additionalRegNumberInput = document.getElementById('additionalRegNumber');
const regDateInput = document.getElementById('regDate');

// Валидация orgCode: только цифры, максимум 10 символов
orgCodeInput.addEventListener('input', (e) => {
  let value = e.target.value;
  value = value.replace(/[^0-9]/g, '');
  if (value.length > 10) {
    value = value.slice(0, 10);
  }
  e.target.value = value;
});

async function loadSessionSettings(keys) {
  return new Promise((resolve, reject) => {
    chrome.storage.session.get(keys, (result) => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
        return;
      }
      resolve(result);
    });
  });
}

async function saveSessionSettings(updates) {
  try {
    await chrome.storage.session.set(updates);
    console.log('Настройки сессии сохранены', updates);
  } catch (error) {
    console.error('Ошибка сохранения сессии', error);
  }
}

async function loadSettings(keys) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(keys, (result) => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
        return;
      }
      resolve(result);
    });
  });
}

async function saveSettings(updates) {
  try {
    await chrome.storage.local.set(updates);
    console.log('Настройки сохранены:', updates);
  } catch (error) {
    console.error('Ошибка сохранения', error);
  }
}

function addMultipleListeners(element, events, callback) {
  events.forEach(event => {
    element.addEventListener(event, callback);
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  const keys = [orgNameInput.id, orgCodeInput.id, regNumberInput.id, additionalRegNumberInput.id];
  const sessionKeys = [regDateInput.id];

  // Загружаем сохранённые значения
  const result = await loadSettings(keys);
  const sessionResult = await loadSessionSettings(sessionKeys);

  // Заполняем поля из local storage
  keys.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.value = result[id] || '';
    }
  });

  // Заполняем поле из session storage
  sessionKeys.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.value = sessionResult[id] || '';
    }
  });

  // --- ГЛАВНОЕ: если в session нет даты, ставим текущую и сохраняем ---
  if (!sessionResult[regDateInput.id]) {
    const today = new Date();
    // Форматируем в YYYY-MM-DD (для input type="date")
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const dateString = `${yyyy}-${mm}-${dd}`;

    regDateInput.value = dateString; // устанавливаем в поле
    await saveSessionSettings({ [regDateInput.id]: dateString }); // сохраняем в session
  } else {
    // Если дата уже была в session, просто убедимся, что она отображается
    regDateInput.value = sessionResult[regDateInput.id];
  }

  // Навешиваем слушатели на сохранение
  const elements = [orgNameInput, orgCodeInput, regNumberInput, additionalRegNumberInput];
  const handler = async (e) => await saveSettings({ [e.target.id]: e.target.value });
  const sessionHandler = async (e) => await saveSessionSettings({ [e.target.id]: e.target.value });

  elements.forEach(el => el.addEventListener('input', handler));
  regDateInput.addEventListener('change', sessionHandler);
});