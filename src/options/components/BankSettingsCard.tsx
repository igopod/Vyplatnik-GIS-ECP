import type { BankModule } from '@/banks/types'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { BankSettings } from '@/shared/types'
import { FieldHint } from './FieldHint'

interface BankSettingsCardProps {
  bank: BankModule
  settings: BankSettings
  onChange: (bank: BankModule, key: string, value: string | boolean) => void
}

export function BankSettingsCard({ bank, settings, onChange }: BankSettingsCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{bank.displayName}</CardTitle>
        <CardDescription>{bank.description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {bank.settings.map((field) => {
          const rawValue = settings[field.key] ?? field.defaultValue
          const id = `${bank.id}-${field.key}`

          if (field.type === 'checkbox') {
            return (
              <div key={field.key} className="flex items-start gap-2">
                <Checkbox
                  id={id}
                  checked={Boolean(rawValue)}
                  onCheckedChange={(value) => onChange(bank, field.key, value)}
                />
                <div className="grid gap-0.5">
                  <Label htmlFor={id}>{field.label}</Label>
                  {field.description && (
                    <p className="text-[11px] text-muted-foreground">{field.description}</p>
                  )}
                </div>
              </div>
            )
          }

          if (field.type === 'select') {
            const options = field.options ?? []
            const value = typeof rawValue === 'string' ? rawValue : ''
            return (
              <div key={field.key} className="grid gap-1.5">
                <div className="flex items-center gap-1.5">
                  <Label htmlFor={id}>{field.label}</Label>
                  {field.description && <FieldHint text={field.description} />}
                </div>
                <Select
                  items={options.map((option) => ({
                    value: option.value,
                    label: option.label,
                  }))}
                  value={value}
                  onValueChange={(next) => {
                    if (typeof next === 'string') onChange(bank, field.key, next)
                  }}
                >
                  <SelectTrigger
                    id={id}
                    className="w-[240px]"
                    title={options.find((option) => option.value === value)?.label}
                  >
                    <SelectValue placeholder={field.placeholder} />
                  </SelectTrigger>
                  <SelectContent className="w-max min-w-(--anchor-width)">
                    {options.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )
          }

          const value = typeof rawValue === 'string' ? rawValue : ''
          return (
            <div key={field.key} className="grid gap-1.5">
              <div className="flex items-center gap-1.5">
                <Label htmlFor={id}>{field.label}</Label>
                {field.description && <FieldHint text={field.description} />}
              </div>
              <Input
                id={id}
                type={field.type === 'number' ? 'number' : 'text'}
                inputMode={field.inputMode}
                maxLength={field.maxLength}
                placeholder={field.placeholder}
                value={value}
                onChange={(event) => {
                  let next = event.target.value
                  if (field.inputMode === 'numeric') {
                    next = next.replace(/[^0-9]/g, '')
                    if (field.maxLength) next = next.slice(0, field.maxLength)
                  }
                  onChange(bank, field.key, next)
                }}
                className="sm:max-w-[320px]"
              />
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
