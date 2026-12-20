import { useMemo } from 'react'
import { Download, Loader2, RefreshCw, Settings } from 'lucide-react'

import { buildBankContext } from '@/banks/prepare'
import { banks, isBankSettingsComplete } from '@/banks/registry'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BankSelect } from './components/BankSelect'
import { EntryRow } from './components/EntryRow'
import { usePopupRegistry } from './usePopupRegistry'

export function App() {
  const {
    status,
    error,
    rows,
    general,
    regDate,
    bankSettings,
    bank,
    bikInfo,
    bikRefreshing,
    bikError,
    selected,
    selectedCount,
    downloadError,
    reload,
    refreshBik,
    toggleSelected,
    changeIncomeCode,
    changeCreditType,
    changeBank,
    download,
  } = usePopupRegistry()

  const filename = useMemo(() => {
    if (status !== 'ready') return ''
    return bank.buildFileName(buildBankContext(general, regDate, bankSettings))
  }, [status, bank, general, regDate, bankSettings])

  const settingsIncomplete =
    !general.orgName || !general.regNumber || !isBankSettingsComplete(bank, bankSettings)

  const handleOpenOptions = () => {
    void chrome.runtime.openOptionsPage()
  }

  return (
    <div className="flex h-[600px] w-[380px] flex-col overflow-hidden bg-background text-foreground">
      <header className="flex flex-col gap-2 border-b p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-heading text-sm font-semibold">Выплатник ГИС ЕЦП</h1>
            <p className="truncate text-[11px] text-muted-foreground" title={filename || undefined}>
              {status === 'ready' ? filename : 'Получение реестра…'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Обновить реестр"
              title="Обновить реестр"
              disabled={status === 'loading'}
              onClick={() => void reload()}
            >
              <RefreshCw />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Настройки"
              title="Настройки"
              onClick={handleOpenOptions}
            >
              <Settings />
            </Button>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <BankSelect
            banks={banks}
            value={bank.id}
            onChange={(id) => void changeBank(id)}
            disabled={status !== 'ready'}
          />
          <Badge variant="secondary">Выбрано: {selectedCount}</Badge>
        </div>
      </header>

      {status === 'loading' && (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-xs text-muted-foreground">
          <Loader2 className="size-5 animate-spin" />
          <p>Получаем реестр с портала…</p>
        </div>
      )}

      {status === 'error' && (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <div className="space-y-1">
            <p className="text-xs font-medium text-destructive">Не удалось получить реестр</p>
            <p className="break-words text-[11px] text-muted-foreground">{error}</p>
          </div>
          <Button size="sm" onClick={() => void reload()}>
            <RefreshCw /> Повторить
          </Button>
        </div>
      )}

      {status === 'ready' && (
        <>
          {(settingsIncomplete || !bikInfo.loaded || bikError) && (
            <div className="flex flex-col gap-1.5 border-b bg-muted/50 px-3 py-2 text-[11px]">
              {settingsIncomplete && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">
                    Не заполнены обязательные настройки.
                  </span>
                  <Button variant="outline" size="xs" onClick={handleOpenOptions}>
                    Открыть
                  </Button>
                </div>
              )}
              {!bikInfo.loaded && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">
                    Справочник БИК не загружен — названия банков могут быть неверными.
                  </span>
                  <Button
                    variant="outline"
                    size="xs"
                    disabled={bikRefreshing}
                    onClick={() => void refreshBik()}
                  >
                    {bikRefreshing ? <Loader2 className="animate-spin" /> : <RefreshCw />}{' '}
                    Загрузить
                  </Button>
                </div>
              )}
              {bikError && <span className="text-destructive">{bikError}</span>}
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {rows.length === 0 ? (
              <p className="p-6 text-center text-xs text-muted-foreground">Реестр пуст</p>
            ) : (
              <div className="flex flex-col gap-2">
                {rows.map((row) => (
                  <EntryRow
                    key={row.prepared.stringNumber}
                    row={row}
                    checked={Boolean(selected[row.prepared.stringNumber])}
                    onCheckedChange={(checked) =>
                      toggleSelected(row.prepared.stringNumber, checked)
                    }
                    onIncomeCodeChange={(code) =>
                      changeIncomeCode(row.prepared.stringNumber, code)
                    }
                    showIncomeCode={bank.usesIncomeCode !== false}
                    creditTypes={bank.creditTypes}
                    onCreditTypeChange={(creditType) =>
                      changeCreditType(row.prepared.stringNumber, creditType)
                    }
                  />
                ))}
              </div>
            )}
          </div>

          <footer className="flex flex-col gap-1 border-t p-3">
            {downloadError && <p className="text-[11px] text-destructive">{downloadError}</p>}
            <Button className="w-full" disabled={selectedCount === 0} onClick={download}>
              <Download /> Скачать реестр ({selectedCount})
            </Button>
          </footer>
        </>
      )}
    </div>
  )
}
