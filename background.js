// Ссылка на реестр берётся из Redux-стейта страницы (см. popup.js),
// перехват загрузок и уведомления больше не используются.
// Здесь остаётся только лог запросов к API портала — удобно сверить
// fileGuid из запроса с fileCsvUuid из стейта при отладке.

chrome.webRequest.onBeforeRequest.addListener(
  (details) => console.log(details.url),
  { urls: ['https://lk-new.sfr.gov.ru/da/api/sk/api/store/load?fileGuid=*'] }
);
