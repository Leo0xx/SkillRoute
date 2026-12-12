// Preferences are optional. In private sessions storage may be blocked.
export function preference(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
export function persist(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}
