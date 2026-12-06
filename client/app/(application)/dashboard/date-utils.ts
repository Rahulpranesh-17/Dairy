export function getDateKey(value: unknown): string {
  if (typeof value !== 'string') return ''
  const date = /^(\d{4}-\d{2}-\d{2})/.exec(value)
  return date?.[1] ?? ''
}

export function getTodayDateKey(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date())
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}`
}
