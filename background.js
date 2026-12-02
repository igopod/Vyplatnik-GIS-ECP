let shouldBlock = false;

// Ссылка, по которой СФР отдаёт реестр
const REGISTRY_URL_PATTERN =
  /^https:\/\/lk-new\.sfr\.gov\.ru\/da\/api\/sk\/api\/store\/load\?fileGuid=/;

chrome.downloads.onCreated.addListener((item) => {
  if (!shouldBlock) return;
  // блокируем только целевой запрос, а не любые загрузки пользователя
  if (!item.url || !REGISTRY_URL_PATTERN.test(item.url)) return;

  shouldBlock = false; // перехватили — снимаем блокировку

  chrome.downloads.cancel(item.id, () => {
    // если файл успел докачаться — lastError будет заполнен, это не страшно
    void chrome.runtime.lastError;
  });

  chrome.runtime.sendMessage(
    { action: 'downloadCreated', url: item.url },
    () => {
      // если popup уже закрыт — тоже не страшно
      void chrome.runtime.lastError;
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon-128.png',
        title: 'Ссылка на реестр получена',
        message: `Ссылка на файл "${item.url}" получена расширением.`
      }, () => void chrome.runtime.lastError);
    }
  );
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'block') {
    shouldBlock = true;
    sendResponse({ ok: true }); // подтверждаем, что блокировка включена
  }
  return false;
});

chrome.webRequest.onBeforeRequest.addListener(
  (details) => console.log(details.url),
  { urls: ['https://lk-new.sfr.gov.ru/da/api/sk/api/store/load?fileGuid=*'] }
);