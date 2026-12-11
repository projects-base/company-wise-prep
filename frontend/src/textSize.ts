/** Reading text size for phones: S / M / L. Stored per browser; styles.css keys the sizes off data-text-size on <html>. */
export type TextSize = 's' | 'm' | 'l'
export const TEXT_SIZES: TextSize[] = ['s', 'm', 'l']
const KEY = 'ui.textSize'

export function getTextSize(): TextSize {
  try {
    const s = localStorage.getItem(KEY) as TextSize | null
    return s && TEXT_SIZES.includes(s) ? s : 'm'
  } catch {
    return 'm'
  }
}

/** Sets data-text-size on <html> (takes effect at once) and remembers the choice. */
export function setTextSize(size: TextSize) {
  document.documentElement.dataset.textSize = size
  try {
    localStorage.setItem(KEY, size)
  } catch {
    /* private window: lasts for this page only */
  }
}
