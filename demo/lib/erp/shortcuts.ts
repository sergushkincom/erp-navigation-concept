/** Keyboard helpers for the demo. Keep the matching rules in one place. */

export function isApplePlatform(
  platform = typeof navigator === 'undefined' ? '' : navigator.platform,
  ua = typeof navigator === 'undefined' ? '' : navigator.userAgent,
): boolean {
  return /Mac|iPhone|iPad|iPod/.test(platform) || /Mac OS X/.test(ua)
}

export function modKLabel(apple = isApplePlatform()): string {
  return apple ? '⌘K' : 'Ctrl+K'
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tag = target.tagName
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (tag !== 'INPUT') return false
  const type = (target as HTMLInputElement).type
  return type !== 'button' && type !== 'submit' && type !== 'checkbox' && type !== 'radio' && type !== 'reset'
}

export function isModK(event: KeyboardEvent): boolean {
  if (event.repeat || event.isComposing) return false
  if (event.altKey || event.shiftKey) return false
  return (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k'
}

export function neighbourId(ids: readonly string[], activeId: string | null, delta: number): string | null {
  if (ids.length === 0) return null
  const found = activeId == null ? -1 : ids.indexOf(activeId)
  const index = found === -1 ? 0 : found
  return ids[(index + delta + ids.length) % ids.length] ?? null
}

export function wrapIndex(index: number, delta: number, length: number): number {
  if (length <= 0) return 0
  return (index + delta + length) % length
}
