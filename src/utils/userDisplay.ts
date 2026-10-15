/** Local-browser time of day (Morning / Afternoon / Evening). */
export function getTimeOfDayGreeting(date = new Date()): string {
  const hour = date.getHours()
  if (hour < 12) return 'Good Morning'
  if (hour < 17) return 'Good Afternoon'
  return 'Good Evening'
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase()
}

export function resolveDisplayName(input: {
  displayName?: string | null
  email?: string | null
  fallback?: string
}): string {
  if (input.displayName?.trim()) return input.displayName.trim()
  if (input.email?.includes('@')) {
    const local = input.email.split('@')[0] ?? ''
    if (local) {
      return local
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .trim()
    }
  }
  return input.fallback ?? 'User'
}
