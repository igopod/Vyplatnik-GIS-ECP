import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { GeneralSettings } from '@/shared/types'
import { FieldHint } from './FieldHint'

interface GeneralSettingsCardProps {
  settings: GeneralSettings
  regDate: string
  onFieldChange: (field: keyof GeneralSettings, value: string) => void
  onRegDateChange: (value: string) => void
}

const FIELD_HINTS: Record<keyof GeneralSettings, string> = {
  orgName: 'Полное наименование вашей организации, до 1024 символов.',
}

export function GeneralSettingsCard({
  settings,
  regDate,
  onFieldChange,
  onRegDateChange,
}: GeneralSettingsCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Общие настройки</CardTitle>
        <CardDescription>
          Используются при формировании имени и содержимого файла реестра.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid gap-1.5">
          <div className="flex items-center gap-1.5">
            <Label htmlFor="orgName">Название организации</Label>
            <FieldHint text={FIELD_HINTS.orgName} />
          </div>
          <Input
            id="orgName"
            name="orgName"
            maxLength={1024}
            placeholder="Полное наименование организации"
            value={settings.orgName}
            onChange={(event) => onFieldChange('orgName', event.target.value)}
          />
        </div>

        <div className="grid gap-1.5 sm:max-w-[240px]">
          <div className="flex items-center gap-1.5">
            <Label htmlFor="regDate">Дата реестра</Label>
            <FieldHint text="Дата реестра. По умолчанию — сегодняшняя; сбрасывается при перезапуске браузера." />
          </div>
          <Input
            id="regDate"
            name="regDate"
            type="date"
            value={regDate}
            onChange={(event) => onRegDateChange(event.target.value)}
          />
        </div>
      </CardContent>
    </Card>
  )
}
