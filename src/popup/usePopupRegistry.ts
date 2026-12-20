import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { BankSettings, GeneralSettings, RegistryRow } from '@/shared/types'
import { buildRegistryFile } from '@/banks/build'
import {
  buildBankContext,
  buildRegistryRows,
  defaultMapEntry,
  prepareEntries,
  selectRegistryRows,
} from '@/banks/prepare'
import { banks, getBankById, loadBankSettings } from '@/banks/registry'
import { resolveBankName } from '@/shared/bic'
import { downloadTextFile } from '@/shared/download'
import { refreshBikDirectoryInBackground } from '@/shared/messaging'
import { loadPortalRegistry } from '@/shared/portal'
import { nextRegistryNumber } from '@/shared/registryNumber'
import {
  EMPTY_GENERAL_SETTINGS,
  getBikDirectory,
  getGeneralSettings,
  getRegDate,
  getSelectedBankId,
  migrateLegacySettings,
  saveSelectedBankId,
  updateBankSettings,
} from '@/shared/storage'
import { hasBikEntries, toErrorMessage } from '@/shared/utils'

export type PopupStatus = 'loading' | 'ready' | 'error'

export interface BikInfo {
  loaded: boolean
  updatedAt: string | null
}

export function usePopupRegistry() {
  const [status, setStatus] = useState<PopupStatus>('loading')
  const [error, setError] = useState<string | null>(null)
  const [rows, setRows] = useState<RegistryRow[]>([])
  const [selected, setSelected] = useState<Record<number, boolean>>({})
  const [general, setGeneral] = useState<GeneralSettings>(EMPTY_GENERAL_SETTINGS)
  const [regDate, setRegDate] = useState('')
  const [bankId, setBankId] = useState(banks[0].id)
  const [bankSettings, setBankSettings] = useState<BankSettings>(banks[0].defaultSettings)
  const [bikInfo, setBikInfo] = useState<BikInfo>({ loaded: false, updatedAt: null })
  const [bikRefreshing, setBikRefreshing] = useState(false)
  const [bikError, setBikError] = useState<string | null>(null)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const downloadingRef = useRef(false)

  const bank = useMemo(() => getBankById(bankId), [bankId])

  const refreshBik = useCallback(async () => {
    setBikRefreshing(true)
    setBikError(null)
    try {
      const response = await refreshBikDirectoryInBackground()
      if (!response.ok) {
        setBikError(response.error)
        return
      }
      const fresh = await getBikDirectory()
      setBikInfo({ loaded: hasBikEntries(fresh), updatedAt: fresh?.updatedAt ?? null })
      setRows((prev) =>
        prev.map((row) => ({
          ...row,
          prepared: { ...row.prepared, bank: resolveBankName(fresh, row.raw.BIC) },
        })),
      )
    } catch (err) {
      setBikError(toErrorMessage(err))
    } finally {
      setBikRefreshing(false)
    }
  }, [])

  const reload = useCallback(async () => {
    setStatus('loading')
    setError(null)
    setDownloadError(null)
    try {
      await migrateLegacySettings()
      const [generalSettings, regDateValue, selectedBankId, directory] = await Promise.all([
        getGeneralSettings(),
        getRegDate(),
        getSelectedBankId(),
        getBikDirectory(),
      ])
      const bankModule = getBankById(selectedBankId)
      const bankSettingsValue = await loadBankSettings(bankModule)
      const rawEntries = await loadPortalRegistry()
      const prepared = prepareEntries(rawEntries, bankModule, bankSettingsValue, directory)
      const directoryLoaded = hasBikEntries(directory)

      setGeneral(generalSettings)
      setRegDate(regDateValue)
      setBankId(bankModule.id)
      setBankSettings(bankSettingsValue)
      setRows(buildRegistryRows(prepared, rawEntries))
      setSelected({})
      setBikInfo({ loaded: directoryLoaded, updatedAt: directory?.updatedAt ?? null })
      setStatus('ready')

      if (!directoryLoaded) void refreshBik()
    } catch (err) {
      setError(toErrorMessage(err))
      setStatus('error')
    }
  }, [refreshBik])

  useEffect(() => {
    let active = true
    // Откладываем старт на таймер: setState не должен вызываться синхронно в теле эффекта
    const timer = setTimeout(() => {
      if (active) void reload()
    }, 0)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [reload])

  const toggleSelected = useCallback((stringNumber: number, checked: boolean) => {
    setSelected((prev) => ({ ...prev, [stringNumber]: checked }))
  }, [])

  const changeIncomeCode = useCallback((stringNumber: number, incomeCode: string) => {
    setRows((prev) =>
      prev.map((row) =>
        row.prepared.stringNumber === stringNumber
          ? { ...row, prepared: { ...row.prepared, incomeCode } }
          : row,
      ),
    )
  }, [])

  const changeCreditType = useCallback((stringNumber: number, creditType: string) => {
    setRows((prev) =>
      prev.map((row) =>
        row.prepared.stringNumber === stringNumber
          ? { ...row, prepared: { ...row.prepared, creditType } }
          : row,
      ),
    )
  }, [])

  const changeBank = useCallback(async (nextBankId: string) => {
    const module = getBankById(nextBankId)
    setBankId(module.id)
    await saveSelectedBankId(module.id)
    const settings = await loadBankSettings(module)
    setBankSettings(settings)
    setRows((prev) =>
      prev.map((row) => {
        const mapped = module.mapEntry
          ? module.mapEntry(row.raw, row.prepared.bank, row.prepared.stringNumber, settings)
          : defaultMapEntry(row.raw, row.prepared.bank, row.prepared.stringNumber)
        return { ...row, prepared: { ...mapped, incomeCode: row.prepared.incomeCode } }
      }),
    )
  }, [])

  const selectedCount = useMemo(
    () => rows.filter((row) => selected[row.prepared.stringNumber]).length,
    [rows, selected],
  )

  const download = useCallback(async () => {
    if (downloadingRef.current) return
    downloadingRef.current = true
    setDownloadError(null)
    try {
      const selectedRows = selectRegistryRows(rows, selected)
      if (selectedRows.length === 0) return
      const ctx = buildBankContext(general, regDate, bankSettings)
      const file = buildRegistryFile(bank, selectedRows, ctx)
      downloadTextFile(file.filename, file.content)
      // Порядковый номер реестра увеличивается для следующего файла.
      // У каждого банка свой счётчик (bankSettings[bankId].regNumber);
      // добавочный номер ВТБ не меняется.
      const nextRegNumber = nextRegistryNumber(
        typeof bankSettings.regNumber === 'string' ? bankSettings.regNumber : undefined,
      )
      if (nextRegNumber === null) return
      setBankSettings((prev) => ({ ...prev, regNumber: nextRegNumber }))
      await updateBankSettings(bank.id, { regNumber: nextRegNumber })
    } catch (err) {
      setDownloadError(toErrorMessage(err))
    } finally {
      downloadingRef.current = false
    }
  }, [rows, selected, general, regDate, bankSettings, bank])

  return {
    status,
    error,
    rows,
    general,
    regDate,
    bankId,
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
  }
}
