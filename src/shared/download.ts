import { encodeWindows1251 } from './cp1251'

/**
 * Скачивает текст в кодировке windows-1251 под указанным именем.
 */
export function downloadTextFile(filename: string, content: string): void {
  // Кодируем в windows-1251 вручную: Blob не умеет эту кодировку
  const blob = new Blob([encodeWindows1251(content)], {
    type: 'text/plain;charset=windows-1251',
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  // Освобождаем URL чуть позже, чтобы скачивание успело стартовать
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
