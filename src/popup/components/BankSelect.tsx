import type { BankModule } from '@/banks/types'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface BankSelectProps {
  banks: BankModule[]
  value: string
  onChange: (bankId: string) => void
  disabled?: boolean
}

export function BankSelect({ banks, value, onChange, disabled }: BankSelectProps) {
  const items = banks.map((bank) => ({ value: bank.id, label: bank.displayName }))

  return (
    <Select
      items={items}
      value={value}
      onValueChange={(next) => {
        if (typeof next === 'string') onChange(next)
      }}
      disabled={disabled}
    >
      <SelectTrigger className="w-40" aria-label="Банк">
        <SelectValue placeholder="Выберите банк" />
      </SelectTrigger>
      <SelectContent>
        {banks.map((bank) => (
          <SelectItem key={bank.id} value={bank.id}>
            {bank.displayName}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
