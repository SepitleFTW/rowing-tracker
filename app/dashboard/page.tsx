'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Session, Athlete } from '@/lib/types'
import { formatTime, daysSince, distanceLabel } from '@/lib/utils'
import StatCard from '@/components/StatCard'
import LeaderboardRow from '@/components/LeaderboardRow'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

type Filter = 'all' | 'junior' | 'open' | 'M' | 'F'

interface LeaderEntry {
  athlete: Athlete
  time_seconds: number
  isNew: boolean
}

export default function DashboardPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [athletes, setAthletes] = useState<Athlete[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [{ data: s }, { data: a }] = await Promise.all([
        supabase
          .from('sessions')
          .select('*, athletes(*)')
          .order('created_at', { ascending: false }),
        supabase.from('athletes').select('*'),
      ])
      setSessions(s ?? [])
      setAthletes(a ?? [])
      setLoading(false)
    }
    load()
  }, [])

  // Sessions this week
  const thisWeek = sessions.filter((s) => daysSince(s.created_at) <= 7)

  // New PBs this week: athlete × distance → check if this week's session is the best
  function isNewPB(s: Session): boolean {
    if (daysSince(s.created_at) > 7) return false
    const allForDistAndAthlete = sessions.filter(
      (x) => x.athlete_id === s.athlete_id && x.distance_m === s.distance_m
    )
    const best = Math.min(...allForDistAndAthlete.map((x) => x.time_seconds))
    return s.time_seconds === best && allForDistAndAthlete.length > 1
  }

  const newPBsCount = sessions.filter(isNewPB).length

  // Squad best 2k
  const all2k = sessions.filter((s) => s.distance_m === 2000)
  const squadBest2k = all2k.length
    ? Math.min(...all2k.map((s) => s.time_seconds))
    : null

  // Avg SPM this week
  const avgSPM = thisWeek.length
    ? Math.round(thisWeek.reduce((sum, s) => sum + s.spm, 0) / thisWeek.length)
    : null

  // Filter athletes
  const filteredAthletes = athletes.filter((a) => {
    if (filter === 'junior') return a.age_group === 'Junior'
    if (filter === 'open') return a.age_group === 'Open'
    if (filter === 'M' || filter === 'F') return a.gender === filter
    return true
  })

  // Leaderboard: best 2k per athlete (filtered)
  const leaderboard: LeaderEntry[] = filteredAthletes
    .map((a) => {
      const athleteSessions = all2k.filter((s) => s.athlete_id === a.id)
      if (!athleteSessions.length) return null
      const best = athleteSessions.reduce((b, s) => (s.time_seconds < b.time_seconds ? s : b))
      return { athlete: a, time_seconds: best.time_seconds, isNew: isNewPB(best) }
    })
    .filter((e): e is LeaderEntry => !!e)
    .sort((a, b) => a.time_seconds - b.time_seconds)

  // Weekly session count per athlete (bar chart — top 8)
  const weeklyBarData = athletes
    .map((a) => ({
      name: a.name.split(' ')[0],
      sessions: thisWeek.filter((s) => s.athlete_id === a.id).length,
    }))
    .filter((d) => d.sessions > 0)
    .sort((a, b) => b.sessions - a.sessions)
    .slice(0, 8)

  const FILTERS: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'junior', label: 'Junior' },
    { key: 'open', label: 'Open' },
    { key: 'M', label: 'Men' },
    { key: 'F', label: 'Women' },
  ]

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <h1 className="mb-6 text-2xl font-bold">Dashboard</h1>

      {/* Summary cards */}
      <div className="mb-6 grid grid-cols-2 gap-3">
        <StatCard
          label="Sessions this week"
          value={loading ? '…' : thisWeek.length}
          sub={`${sessions.length} total`}
        />
        <StatCard
          label="New PBs this week"
          value={loading ? '…' : newPBsCount}
          accent
        />
        <StatCard
          label="Squad best 2k"
          value={loading || !squadBest2k ? '—' : formatTime(squadBest2k)}
          accent={!!squadBest2k}
        />
        <StatCard
          label="Avg SPM (week)"
          value={loading || !avgSPM ? '—' : avgSPM}
          sub="strokes/min"
        />
      </div>

      {/* Activity chart */}
      {weeklyBarData.length > 0 && (
        <section className="mb-6">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Sessions this week
          </p>
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={weeklyBarData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                />
                <Bar dataKey="sessions" fill="#0d9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Leaderboard */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">2k Leaderboard</p>
        </div>

        {/* Filter chips */}
        <div className="mb-3 flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                filter === f.key ? 'bg-teal-500 text-slate-950' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-900" />
            ))}
          </div>
        ) : leaderboard.length === 0 ? (
          <p className="py-8 text-center text-slate-500">No 2k results yet.</p>
        ) : (
          <div className="space-y-2">
            {leaderboard.map((entry, idx) => (
              <LeaderboardRow
                key={entry.athlete.id}
                rank={idx + 1}
                name={entry.athlete.name}
                school={entry.athlete.school}
                timeSeconds={entry.time_seconds}
                isNew={entry.isNew}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
