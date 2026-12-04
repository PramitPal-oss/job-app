// When Refresh may be used again. Only a timestamp; the server enforces the real cooldown.
const KEY = "jt-refresh-until"
const listeners = new Set<() => void>()

export const cooldownUntil = () => Number(globalThis.localStorage?.getItem(KEY) ?? 0)

export function startCooldown(seconds: number) {
  localStorage.setItem(KEY, String(Date.now() + seconds * 1000))
  listeners.forEach((notify) => notify())
}

export function subscribeCooldown(notify: () => void) {
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
  }
}
