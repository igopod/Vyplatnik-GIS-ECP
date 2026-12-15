import { useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'

import { banks, loadBankSettings } from '@/banks/registry'
import type { BankModule } from '@/banks/types'
import { refreshBikDirectoryInBackground } from '@/shared/messaging'
import {
  EMPTY_GENERAL_SETTINGS,
  getBikDirectory,
  getGeneralSettings,
  getRegDate,
  migrateLegacySettings,
  saveBankSettings,
  saveGeneralSettings,
  saveRegDate,
} from '@/shared/storage'
import type { BankSettings, GeneralSettings } from '@/shared/types'
import { hasBikEntries, toErrorMessage } from '@/shared/utils'
import { BankSettingsCard } from './components/BankSettingsCard'
import { BikDirectoryCard } from './components/BikDirectoryCard'
import { GeneralSettingsCard } from './components/GeneralSettingsCard'

interface BikState {
  loaded: boolean
  updatedAt: string | null
  count: number
}

export function App() {
  const [loading, setLoading] = useState(true)
  const [general, setGeneral] = useState<GeneralSettings>(EMPTY_GENERAL_SETTINGS)
  const [regDate, setRegDate] = useState('')
  const [bankSettings, setBankSettings] = useState<Record<string, BankSettings>>({})
  const [bik, setBik] = useState<BikState>({ loaded: false, updatedAt: null, count: 0 })
  const [bikRefreshing, setBikRefreshing] = useState(false)
  const [bikError, setBikError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      await migrateLegacySettings()
      const [generalSettings, regDateValue, directory, bankSettingsEntries] = await Promise.all([
        getGeneralSettings(),
        getRegDate(),
        getBikDirectory(),
        Promise.all(
          banks.map(async (bank) => [bank.id, await loadBankSettings(bank)] as const),
        ),
      ])
      if (cancelled) return
      setGeneral(generalSettings)
      setRegDate(regDateValue)
      setBankSettings(Object.fromEntries(bankSettingsEntries))
      setBik({
        loaded: hasBikEntries(directory),
        updatedAt: directory?.updatedAt ?? null,
        count: directory ? Object.keys(directory.entries).length : 0,
      })
      setLoading(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const handleGeneralChange = (field: keyof GeneralSettings, value: string) => {
    const nextValue =
      field === 'orgCode' ? value.replace(/[^0-9]/g, '').slice(0, 10) : value
    const next: GeneralSettings = { ...general, [field]: nextValue }
    setGeneral(next)
    void saveGeneralSettings(next)
  }

  const handleRegDateChange = (value: string) => {
    setRegDate(value)
    void saveRegDate(value)
  }

  const handleBankSettingChange = (
    bank: BankModule,
    key: string,
    value: string | boolean,
  ) => {
    const nextBank: BankSettings = {
      ...(bankSettings[bank.id] ?? bank.defaultSettings),
      [key]: value,
    }
    setBankSettings((prev) => ({ ...prev, [bank.id]: nextBank }))
    void saveBankSettings(bank.id, nextBank)
  }

  const handleRefreshBik = useCallback(async () => {
    setBikRefreshing(true)
    setBikError(null)
    try {
      const response = await refreshBikDirectoryInBackground()
      if (!response.ok) {
        setBikError(response.error)
        return
      }
      const directory = await getBikDirectory()
      setBik({
        loaded: hasBikEntries(directory),
        updatedAt: directory?.updatedAt ?? response.updatedAt,
        count: directory ? Object.keys(directory.entries).length : 0,
      })
    } catch (err) {
      setBikError(toErrorMessage(err))
    } finally {
      setBikRefreshing(false)
    }
  }, [])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex max-w-2xl flex-col gap-4 p-6">
        <header className="space-y-1">
          <h1 className="font-heading text-lg font-semibold">Настройки</h1>
          <p className="text-xs text-muted-foreground">
            Выплатник ГИС ЕЦП — изменения сохраняются автоматически.
          </p>
        </header>

        <GeneralSettingsCard
          settings={general}
          regDate={regDate}
          onFieldChange={handleGeneralChange}
          onRegDateChange={handleRegDateChange}
        />

        {banks.map((bank) => (
          <BankSettingsCard
            key={bank.id}
            bank={bank}
            settings={bankSettings[bank.id] ?? bank.defaultSettings}
            onChange={handleBankSettingChange}
          />
        ))}

        <BikDirectoryCard
          loaded={bik.loaded}
          updatedAt={bik.updatedAt}
          count={bik.count}
          refreshing={bikRefreshing}
          error={bikError}
          onRefresh={() => void handleRefreshBik()}
        />
      </div>
    </div>
  )
}
