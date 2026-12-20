# План реализации — модуль банка «Сбербанк»

> Статус: реализовано (см. `src/banks/sber/*`).

## Overview

Добавить в расширение модуль банка «Сбербанк», формирующий электронный реестр
на зачисление зарплаты (`<ЗачислениеЗарплаты>`) в формате XML (windows-1251)
согласно инструкции. Модуль подключается по принципу модульности: новые файлы
`src/banks/sber/*` + регистрация в `src/banks/registry.ts`. Модуль ВТБ и его UI
не меняются. Для Сбербанка скрывается селектор «Код вида дохода» (флаг
`usesIncomeCode`).

Реализуется только режим «ЗачислениеЗарплаты»; «ОткрытиеСчетов» и режимы
результатов — вне рамок (архитектура позволяет добавить позже).

## Types

`src/banks/types.ts` — в `BankModule` добавлен необязательный флаг:

```ts
/** Нужен ли реестру селектор «Код вида дохода» в списке записей (по умолчанию true). */
usesIncomeCode?: boolean
```

## Files

Новые:
- `src/banks/sber/creditTypes.ts` — `SBER_CREDIT_TYPES` (код + наименование),
  `SBER_DEFAULT_CREDIT_TYPE` (`'24'`), `isSberCreditType`, `resolveSberCreditType`.
- `src/banks/sber/settings.ts` — `sberSettingsSchema`, `sberDefaultSettings`.
- `src/banks/sber/filename.ts` — `buildFileName`.
- `src/banks/sber/format.ts` — `buildStartString`, `buildEntryString`, `buildEndString`, `buildSberRegistryFile`, `escapeXml`, `normalizeDecimal`.
- `src/banks/sber/mapEntry.ts` — `mapSberEntry`.
- `src/banks/sber/index.ts` — `sberBank: BankModule`.

Изменённые:
- `src/banks/types.ts` — `usesIncomeCode?`, `creditTypes?`.
- `src/shared/types.ts` — `PreparedEntry.creditType`.
- `src/banks/prepare.ts`, `src/banks/vtb/mapEntry.ts` — `creditType: ''`.
- `src/banks/registry.ts` — регистрация `sberBank` в массиве `banks`.
- `src/popup/components/EntryRow.tsx` — проп `showIncomeCode`, селектор «Вид зачисления».
- `src/popup/App.tsx` — `showIncomeCode={bank.usesIncomeCode !== false}`, `creditTypes`, `onCreditTypeChange`.
- `src/popup/usePopupRegistry.ts` — `changeCreditType`.
- `src/options/components/BankSettingsCard.tsx` — ширина выпадающего списка по содержимому.
- `README.md` — описание поддержки Сбербанка.

## Настройки Сбербанка

| key | label | maxLength | required | по умолчанию |
|---|---|---|---|---|
| `contractNumber` | Номер договора | 8 | да | `''` |
| `contractDate` | Дата договора | 10 | нет | `''` |
| `inn` | ИНН организации | 12 | нет | `''` |
| `settlementAccount` | Расчётный счёт организации | 20 | нет | `''` |
| `bik` | БИК банка организации | 9 | нет | `''` |
| `branchCode` | Отделение банка | 4 | да | `''` |
| `subBranchCode` | Филиал отделения банка | 4 | да | `''` |
| `regNumber` | Номер реестра | 3 | да | `'1'` |
| `currencyCode` | Код валюты | 3 | да | `'810'` |
| `creditType` | Вид зачисления по умолчанию | select (перечень видов зачислений) | да | `'24'` |

## Functions

- `buildFileName(ctx)` — `TTTTNNNz.xml`: `TTTT` = `branchCode`, `NNN` = `ctx.bank.regNumber.padStart(3, '0')`.
- `buildStartString(ctx)` — `<?xml ...?>`, `<СчетаПК ...attrs>`, `<ЗачислениеЗарплаты>`.
- `buildEntryString(raw, prepared, ctx)` — `<Сотрудник Нпп="N">` с `Фамилия`, `Имя`, `Отчество` (при наличии), `ОтделениеБанка`, `ФилиалОтделенияБанка`, `ЛицевойСчет`, `Сумма`, `КодВалюты`.
- `buildEndString(rows, ctx)` — закрытие секции, `<ВидЗачислений>`, `<КонтрольныеСуммы>` (количество и `СуммаИтого`) для одной секции.
- `buildSberRegistryFile(rows, ctx)` — полная сборка: записи группируются по коду вида зачисления (`prepared.creditType`), для каждой группы — своя секция `<ЗачислениеЗарплаты>` + `<ВидЗачислений>`; `<КонтрольныеСуммы>` считаются по всему реестру. Если код у всех записей один, XML совпадает с прежним.
- `mapSberEntry(raw, bankName, stringNumber, bank)` — `PreparedEntry` (accountType `Лицевой счет`, сумма нормализуется, `creditType` берётся из настроек банка, по умолчанию `'24'`).

## Виды зачислений

Перечень допустимых видов зачислений Сбербанка (столбец «Разрешение проведения
валютной операции по реестру» не используется):

| код | наименование |
|---|---|
| 01 | Заработная плата |
| 02 | Стипендия |
| 07 | Прочие выплаты |
| 16 | Аванс по заработной плате |
| 17 | Командировочные |
| 18 | Премия работникам |
| 19 | Отпускные |
| 22 | Алименты |
| 23 | Гонорар |
| 24 | Материальная помощь (по умолчанию) |
| 25 | Компенсации |
| 27 | Пособие по временной нетрудоспособности (больничные) |
| 28 | Расчет при увольнении |

В карточке записи выводится селектор «Вид зачисления» с пунктами
`код - Наименование` (модуль банка объявляет список через `creditTypes`).
Код по умолчанию задаётся на странице настроек в блоке Сбербанка.

## Dependencies

Новые пакеты не требуются. Переиспользуются `build.ts`, `prepare.ts`, `download.ts` (CP1251).

## Testing

`npm run build` (`tsc -b && vite build`) и `npm run lint` — пройдены. Ручная
проверка: выбор банка, форма настроек, скрытие селектора «Код вида дохода» для
Сбербанка, корректность имени файла и XML.

## Assumptions

1. Только режим «ЗачислениеЗарплаты».
2. `NNN` в имени файла = «Номер реестра» из настроек Сбербанка (дополняется нулями до 3 цифр); атрибут `НомерРеестра` берётся оттуда же. Общие «Номер реестра» и «Добавочный номер» относятся к реестру ВТБ. После скачивания реестра номер реестра выбранного банка автоматически увеличивается на 1 (`nextRegistryNumber`, у каждого банка свой счётчик в его настройках).
3. `<КодВалюты>` включается в каждую запись (по умолчанию 810).
4. Имя элемента — `<ВидЗачислений>`; значение берётся из выбранного кода записи,
   при разных кодах записи группируются в отдельные секции `<ЗачислениеЗарплаты>`.
5. `ДатаФормирования` и `ДатаРеестра` = дата реестра (`regDate`, `YYYY-MM-DD`).
6. `<Отчество>` выводится только при заполнении; ФИО в исходном регистре.
7. Подпись (ЭЦП) файла — вне рамок расширения.

## Implementation Order

1. `types.ts` → 2. `sber/settings.ts` → 3. `sber/filename.ts` → 4. `sber/format.ts`
→ 5. `sber/mapEntry.ts` → 6. `sber/index.ts` → 7. `registry.ts` → 8. `EntryRow.tsx`
+ `App.tsx` → 9. `README.md` → 10. build/lint.