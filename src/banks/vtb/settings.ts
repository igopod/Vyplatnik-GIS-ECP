import type { BankSettingField } from '@/banks/types'
import type { BankSettings } from '@/shared/types'

/** Настройки банка ВТБ (редактируются на странице options). */
export const vtbSettingsSchema: BankSettingField[] = [
  {
    key: 'orgCode',
    label: 'Код организации',
    type: 'text',
    inputMode: 'numeric',
    description:
      'Идентификатор вашей организации, 10 цифр. Указан на вкладке «Параметры договора» в разделе «Зарплатный проект».',
    placeholder: '10 цифр',
    maxLength: 10,
    required: true,
    defaultValue: '',
  },
  {
    key: 'defaultIncomeCode',
    label: 'Код вида дохода по умолчанию',
    type: 'select',
    description:
      'Значение поля «Код вида дохода», которое подставляется для каждой записи при загрузке реестра.',
    options: [
      { value: '1', label: '1' },
      { value: '2', label: '2' },
      { value: '3', label: '3' },
      { value: '4', label: '4' },
      { value: '5', label: '5' },
    ],
    defaultValue: '2',
  },
  {
    key: 'accountType',
    label: 'Тип счёта',
    type: 'text',
    description: 'Подпись типа счёта, которая отображается в списке записей.',
    placeholder: 'Счет',
    maxLength: 32,
    defaultValue: 'Счет',
  },
]

export const vtbDefaultSettings: BankSettings = {
  orgCode: '',
  defaultIncomeCode: '2',
  accountType: 'Счет',
}
