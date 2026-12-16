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
- `src/banks/sber/settings.ts` — `sberSettingsSchema`, `sberDefaultSettings`.
- `src/banks/sber/filename.ts` — `buildFileName`.
- `src/banks/sber/format.ts` — `buildStartString`, `buildEntryString`, `buildEndString`, `escapeXml`, `normalizeDecimal`.
- `src/banks/sber/mapEntry.ts` — `mapSberEntry`.
- `src/banks/sber/index.ts` — `sberBank: BankModule`.

Изменённые:
- `src/banks/types.ts` — `usesIncomeCode?`.
- `src/banks/registry.ts` — регистрация `sberBank` в массиве `banks`.
- `src/popup/components/EntryRow.tsx` — проп `showIncomeCode`.
- `src/popup/App.tsx` — `showIncomeCode={bank.usesIncomeCode !== false}`.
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
| `currencyCode` | Код валюты | 3 | да | `'810'` |
| `creditType` | Вид зачислений | 2 | да | `'01'` |

## Functions

- `buildFileName(ctx)` — `TTTTNNNz.xml`: `TTTT` = `branchCode`, `NNN` = `regNumber.padStart(3, '0')`.
- `buildStartString(ctx)` — `<?xml ...?>`, `<СчетаПК ...attrs>`, `<ЗачислениеЗарплаты>`.
- `buildEntryString(raw, prepared, ctx)` — `<Сотрудник Нпп="N">` с `Фамилия`, `Имя`, `Отчество` (при наличии), `ОтделениеБанка`, `ФилиалОтделенияБанка`, `ЛицевойСчет`, `Сумма`, `КодВалюты`.
- `buildEndString(rows, ctx)` — закрытие секции, `<ВидЗачислений>`, `<КонтрольныеСуммы>` (количество и `СуммаИтого`).
- `mapSberEntry(raw, bankName, stringNumber)` — `PreparedEntry` (accountType `Лицевой счет`, сумма нормализуется).

## Dependencies

Новые пакеты не требуются. Переиспользуются `build.ts`, `prepare.ts`, `download.ts` (CP1251).

## Testing

`npm run build` (`tsc -b && vite build`) и `npm run lint` — пройдены. Ручная
проверка: выбор банка, форма настроек, скрытие селектора «Код вида дохода» для
Сбербанка, корректность имени файла и XML.

## Assumptions

1. Только режим «ЗачислениеЗарплаты».
2. `NNN` в имени файла = общий «Номер реестра» (дополняется нулями до 3 цифр).
3. `<КодВалюты>` включается в каждую запись (по умолчанию 810).
4. Имя элемента — `<ВидЗачислений>`.
5. `ДатаФормирования` и `ДатаРеестра` = дата реестра (`regDate`, `YYYY-MM-DD`).
6. `<Отчество>` выводится только при заполнении; ФИО в исходном регистре.
7. Подпись (ЭЦП) файла — вне рамок расширения.

## Implementation Order

1. `types.ts` → 2. `sber/settings.ts` → 3. `sber/filename.ts` → 4. `sber/format.ts`
→ 5. `sber/mapEntry.ts` → 6. `sber/index.ts` → 7. `registry.ts` → 8. `EntryRow.tsx`
+ `App.tsx` → 9. `README.md` → 10. build/lint.