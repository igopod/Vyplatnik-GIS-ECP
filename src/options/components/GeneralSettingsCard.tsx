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
  orgCode:
    'Идентификатор вашей организации, 10 цифр. Указан на вкладке «Параметры договора» в разделе «Зарплатный проект».',
  regNumber:
    'Порядковый номер реестра. Должен быть указан для всех групп обслуживания (схем зачисления клиента). До 10 символов.',
  additionalRegNumber:
    'Добавочный номер реестра. Необязательная часть. От 2 до 10 символов.',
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

        <div className="grid gap-1.5">
          <div className="flex items-center gap-1.5">
            <Label htmlFor="orgCode">Код организации</Label>
            <FieldHint text={FIELD_HINTS.orgCode} />
          </div>
          <Input
            id="orgCode"
            name="orgCode"
            inputMode="numeric"
            maxLength={10}
            placeholder="10 цифр"
            value={settings.orgCode}
            onChange={(event) => onFieldChange('orgCode', event.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <div className="flex items-center gap-1.5">
              <Label htmlFor="regNumber">Номер реестра</Label>
              <FieldHint text={FIELD_HINTS.regNumber} />
            </div>
            <Input
              id="regNumber"
              name="regNumber"
              maxLength={10}
              placeholder="2 цифры"
              value={settings.regNumber}
              onChange={(event) => onFieldChange('regNumber', event.target.value)}
            />
          </div>

          <div className="grid gap-1.5">
            <div className="flex items-center gap-1.5">
              <Label htmlFor="additionalRegNumber">Добавочный номер</Label>
              <FieldHint text={FIELD_HINTS.additionalRegNumber} />
            </div>
            <Input
              id="additionalRegNumber"
              name="additionalRegNumber"
              maxLength={10}
              placeholder="2 цифры"
              value={settings.additionalRegNumber}
              onChange={(event) => onFieldChange('additionalRegNumber', event.target.value)}
            />
          </div>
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
