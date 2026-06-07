export function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  const secsFixed = secs.toFixed(1).padStart(4, '0')
  return `${mins}:${secsFixed}`
}

export function parseTime(time: string): number {
  const parts = time.split(':')
  if (parts.length !== 2) return 0
  return parseInt(parts[0]) * 60 + parseFloat(parts[1])
}

export function formatSplit(splitSeconds: number): string {
  return formatTime(splitSeconds)
}

export function parseSplit(split: string): number {
  return parseTime(split)
}

export function calcSplit(distanceM: number, timeSeconds: number): number {
  if (distanceM === 0) return 0
  return (timeSeconds / distanceM) * 500
}

export function distanceLabel(m: number): string {
  const labels: Record<number, string> = { 2000: '2k', 5000: '5k', 6000: '6k' }
  return labels[m] ?? `${m}m`
}

export function daysSince(dateStr: string): number {
  const diff = Date.now() - new Date(dateStr).getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24))
}

export function shortDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
  })
}

export function sessionLabel(s: { distance_m: number; time_seconds: number; session_type: string }): string {
  return `${distanceLabel(s.distance_m)} ${s.session_type} — ${formatTime(s.time_seconds)}`
}
