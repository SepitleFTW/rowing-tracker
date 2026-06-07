import { formatTime } from '@/lib/utils'

interface LeaderboardRowProps {
  rank: number
  name: string
  school: string
  timeSeconds: number
  isNew?: boolean
}

const MEDAL: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' }

export default function LeaderboardRow({ rank, name, school, timeSeconds, isNew }: LeaderboardRowProps) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
      <span className="w-7 text-center text-lg">{MEDAL[rank] ?? <span className="text-sm font-bold text-slate-500">#{rank}</span>}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate font-semibold text-slate-100">{name}</p>
          {isNew && (
            <span className="shrink-0 rounded bg-teal-900 px-1.5 py-0.5 text-[10px] font-bold text-teal-300">
              NEW PB
            </span>
          )}
        </div>
        <p className="truncate text-xs text-slate-400">{school}</p>
      </div>
      <p className="shrink-0 font-mono font-bold text-teal-400">{formatTime(timeSeconds)}</p>
    </div>
  )
}
