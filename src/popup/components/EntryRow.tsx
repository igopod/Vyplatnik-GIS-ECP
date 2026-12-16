import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { INCOME_CODES } from '@/shared/incomeCodes'
import type { RegistryRow } from '@/shared/types'

interface EntryRowProps {
  row: RegistryRow
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  onIncomeCodeChange: (incomeCode: string) => void
  showIncomeCode: boolean
}

export function EntryRow({
  row,
  checked,
  onCheckedChange,
  onIncomeCodeChange,
  showIncomeCode,
}: EntryRowProps) {
  const { prepared } = row

  return (
    <div
      className={cn(
        'flex gap-2 rounded-lg border p-2 transition-colors',
        checked ? 'border-primary/50 bg-primary/5' : 'border-border bg-card',
      )}
    >
      <Checkbox
        className="mt-0.5"
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value)}
        aria-label={`Выбрать запись ${prepared.stringNumber}`}
      />

      <div className="min-w-0 flex-1 space-y-1">
        <div className="truncate text-xs font-medium" title={prepared.name}>
          {prepared.name}
        </div>

        <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
          <span>СНИЛС: {prepared.snils}</span>
          <span>Сумма: {prepared.summ}</span>
        </div>

        <div className="truncate text-[11px] text-muted-foreground" title={prepared.bank}>
          {prepared.bank}
        </div>

        <div className="truncate text-[11px] text-muted-foreground">
          {prepared.accountType} {prepared.accountNumber}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showIncomeCode && (
            <>
              <span className="text-[11px] text-muted-foreground">Код вида дохода</span>
              <Select
                value={prepared.incomeCode}
                onValueChange={(value) => {
                  if (typeof value === 'string') onIncomeCodeChange(value)
                }}
              >
                <SelectTrigger size="sm" className="w-14" aria-label="Код вида дохода">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INCOME_CODES.map((option) => (
                    <SelectItem key={option.value} value={option.value} title={option.title}>
                      {option.value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}
          <span className="ml-auto text-[11px] text-muted-foreground">
            Код события: {prepared.eventType}
          </span>
        </div>
      </div>
    </div>
  )
}
