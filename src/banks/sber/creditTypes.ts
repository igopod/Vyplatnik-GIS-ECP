import type { BankSettingOption } from '@/banks/types'

/**
 * Виды зачислений из перечня допустимых видов зачислений ПАО Сбербанк
 * (в рамках «зарплатных» проектов). Столбец «Разрешение проведения валютной
 * операции по реестру» не используется.
 */
export const SBER_CREDIT_TYPES: BankSettingOption[] = [
  { value: '01', label: '01 - Заработная плата' },
  { value: '02', label: '02 - Стипендия' },
  { value: '07', label: '07 - Прочие выплаты' },
  { value: '16', label: '16 - Аванс по заработной плате' },
  { value: '17', label: '17 - Командировочные' },
  { value: '18', label: '18 - Премия работникам' },
  { value: '19', label: '19 - Отпускные' },
  { value: '22', label: '22 - Алименты' },
  { value: '23', label: '23 - Гонорар' },
  { value: '24', label: '24 - Материальная помощь' },
  { value: '25', label: '25 - Компенсации' },
  {
    value: '27',
    label: '27 - Пособие по временной нетрудоспособности (больничные)',
  },
  { value: '28', label: '28 - Расчет при увольнении' },
]

/** Код вида зачисления по умолчанию. */
export const SBER_DEFAULT_CREDIT_TYPE = '24'

/** Проверяет, что код есть в перечне видов зачислений Сбербанка. */
export function isSberCreditType(value: string): boolean {
  return SBER_CREDIT_TYPES.some((option) => option.value === value)
}

/** Возвращает код из перечня или значение по умолчанию. */
export function resolveSberCreditType(value: string | boolean | undefined): string {
  const code = typeof value === 'string' ? value.trim() : ''
  return isSberCreditType(code) ? code : SBER_DEFAULT_CREDIT_TYPE
}
