// Тонкие обёртки над chrome.storage (promise-based API MV3).

export async function storageGetValue<T>(key: string): Promise<T | undefined> {
  const result = await chrome.storage.local.get(key)
  return result[key] as T | undefined
}

export async function storageSetValue(key: string, value: unknown): Promise<void> {
  await chrome.storage.local.set({ [key]: value })
}

export async function sessionGetValue<T>(key: string): Promise<T | undefined> {
  const result = await chrome.storage.session.get(key)
  return result[key] as T | undefined
}

export async function sessionSetValue(key: string, value: unknown): Promise<void> {
  await chrome.storage.session.set({ [key]: value })
}
