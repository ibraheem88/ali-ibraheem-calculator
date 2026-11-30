import * as Clipboard from 'expo-clipboard'
import { Platform } from 'react-native'

/**
 * Copies text and reports honestly whether it worked (S-12).
 *
 * On iOS and Android, expo-clipboard is used.
 *
 * On the web, expo-clipboard is not used: when the Clipboard API fails it falls
 * back to document.execCommand('copy') but ignores that call's return value, so
 * it reports success even when the browser refused to copy. Here both routes
 * are tried and the real result is returned, so the UI only says "Copied" when
 * the text was copied, and otherwise shows the select-and-copy fallback.
 */
export async function copyText(text: string): Promise<boolean> {
  if (Platform.OS !== 'web') {
    try {
      return await Clipboard.setStringAsync(text)
    } catch {
      return false
    }
  }

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Not allowed, e.g. a page served over plain http. Try the older route.
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  // Off screen and fixed, so selecting it does not scroll the page.
  textarea.style.position = 'fixed'
  textarea.style.top = '0'
  textarea.style.left = '-9999px'
  document.body.appendChild(textarea)
  try {
    textarea.select()
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    textarea.remove()
  }
}
