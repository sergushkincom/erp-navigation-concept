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

export function isHelpKey(
  event: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey' | 'repeat' | 'isComposing'>,
): boolean {
  if (event.repeat || event.isComposing) return false
  if (event.metaKey || event.ctrlKey || event.altKey) return false
  return event.key === '?'
}

export type ShortcutRow = {
  keys: readonly string[]
  action: string
}

export type ShortcutGroup = {
  title: string
  rows: readonly ShortcutRow[]
}

/** Every hotkey the demo actually handles. The cheat sheet reads this list. */
export function shortcutGroups(apple = isApplePlatform()): ShortcutGroup[] {
  const jump = modKLabel(apple)
  return [
    {
      title: 'Jump list',
      rows: [
        { keys: [jump], action: 'Open or close the jump list' },
        { keys: ['/'], action: 'Open the jump list' },
        { keys: ['↑', '↓'], action: 'Move through the list' },
        { keys: ['Enter'], action: 'Run the highlighted row' },
        { keys: ['Esc'], action: 'Close the jump list' },
      ],
    },
    {
      title: 'Tabs',
      rows: [
        { keys: ['Alt+←', 'Alt+→'], action: 'Previous or next open tab' },
        { keys: ['←', '→'], action: 'Move between tabs when a tab is focused' },
        { keys: ['Home', 'End'], action: 'First or last open tab' },
        { keys: ['Delete', 'Backspace'], action: 'Close the focused tab' },
      ],
    },
    {
      title: 'Mode',
      rows: [
        { keys: ['Alt+1'], action: 'Switch to Current state' },
        { keys: ['Alt+2'], action: 'Switch to Concept' },
        { keys: ['Alt+3'], action: 'Turn Sketch on or off' },
        { keys: ['←', '→'], action: 'Switch mode when the mode switch is focused' },
      ],
    },
    {
      title: 'Shortcuts sheet',
      rows: [
        { keys: ['?'], action: 'Open or close this list' },
        { keys: ['Esc'], action: 'Close this list, the jump list, or the phone menu' },
      ],
    },
  ]
}

export function shortcutToastText(combo: string, action: string): string {
  return `${combo} · ${action}`
}
