import { Loader2, RefreshCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

interface BikDirectoryCardProps {
  loaded: boolean
  updatedAt: string | null
  count: number
  refreshing: boolean
  error: string | null
  onRefresh: () => void
}

function formatDateTime(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('ru-RU')
}

export function BikDirectoryCard({
  loaded,
  updatedAt,
  count,
  refreshing,
  error,
  onRefresh,
}: BikDirectoryCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Справочник БИК</CardTitle>
        <CardDescription>
          Наименования банков подтягиваются из справочника ЦБ РФ и обновляются автоматически раз в
          сутки.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1 text-xs text-muted-foreground">
          {loaded ? (
            <>
              <p>Записей в справочнике: {count}</p>
              <p>Последнее обновление: {formatDateTime(updatedAt)}</p>
            </>
          ) : (
            <p>Справочник ещё не загружен.</p>
          )}
          {error && <p className="text-destructive">{error}</p>}
        </div>
        <Button variant="outline" size="sm" disabled={refreshing} onClick={onRefresh}>
          {refreshing ? <Loader2 className="animate-spin" /> : <RefreshCw />} Обновить справочник
        </Button>
      </CardContent>
    </Card>
  )
}
