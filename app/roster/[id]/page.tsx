'use client'

export const dynamic = 'force-dynamic'

import { use, useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { Athlete, Session, PB_DISTANCES } from '@/lib/types'
import { formatTime, formatSplit, distanceLabel, shortDate } from '@/lib/utils'
import ProgressChart from '@/components/ProgressChart'

interface Props {
  params: Promise<{ id: string }>
}

export default function AthleteDetailPage({ params }: Props) {
  const { id } = use(params)
  const [athlete, setAthlete] = useState<Athlete | null>(null)
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [{ data: a }, { data: s }] = await Promise.all([
        supabase.from('athletes').select('*').eq('id', id).single(),
        supabase.from('sessions').select('*').eq('athlete_id', id).order('created_at', { ascending: false }),
      ])
      setAthlete(a ?? null)
      setSessions(s ?? [])
      setLoading(false)
    }
    load()
  }, [id])

  function pbFor(distM: number): Session | null {
    const matching = sessions.filter((s) => s.distance_m === distM)
    if (!matching.length) return null
    return matching.reduce((best, s) => (s.time_seconds < best.time_seconds ? s : best))
  }

  const chartData2k = sessions
    .filter((s) => s.distance_m === 2000)
    .map((s) => ({ date: s.created_at, time_seconds: s.time_seconds }))
    .reverse()

  if (loading) {
    return (
      <div className="mx-auto max-w-lg px-4 py-6 space-y-4">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-slate-800" />
        <div className="h-48 animate-pulse rounded-xl bg-slate-900" />
        <div className="h-32 animate-pulse rounded-xl bg-slate-900" />
      </div>
    )
  }

  if (!athlete) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-slate-400">Athlete not found.</p>
        <Link href="/roster" className="mt-4 inline-block text-teal-400">← Roster</Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <Link href="/roster" className="text-slate-400 hover:text-slate-200">←</Link>
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-500/10 text-lg font-bold text-teal-400">
          {athlete.name.charAt(0)}
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-100">{athlete.name}</h1>
          <p className="text-sm text-slate-400">{athlete.school} · {athlete.age_group} · {athlete.gender}</p>
        </div>
      </div>

      {/* Personal Bests */}
      <section className="mb-6">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Personal Bests</h2>
        <div className="grid grid-cols-3 gap-3">
          {PB_DISTANCES.map((dist) => {
            const pb = pbFor(dist)
            return (
              <div key={dist} className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-center">
                <p className="mb-1 text-xs font-medium text-slate-500">{distanceLabel(dist)}</p>
                <p className="font-mono text-base font-bold text-teal-400">
                  {pb ? formatTime(pb.time_seconds) : '—'}
                </p>
                {pb && <p className="mt-0.5 text-[10px] text-slate-500">{shortDate(pb.created_at)}</p>}
              </div>
            )
          })}
        </div>
      </section>

      {/* 2k Progress Chart */}
      <section className="mb-6">
        <ProgressChart data={chartData2k} title="2k Progress" />
      </section>

      {/* Session History */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Session History ({sessions.length})
        </h2>
        {sessions.length === 0 ? (
          <p className="py-8 text-center text-slate-500">No sessions logged yet.</p>
        ) : (
          <div className="space-y-2">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="flex items-start justify-between rounded-xl border border-slate-800 bg-slate-900 px-4 py-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-xs font-semibold uppercase text-slate-400">
                      {s.session_type}
                    </span>
                    <span className="text-sm font-medium text-slate-200">
                      {distanceLabel(s.distance_m)}
                    </span>
                    {s.ai_extracted && (
                      <span className="text-[10px] font-bold text-teal-600">AI</span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-xs text-slate-400">
                    <span>Split {formatSplit(s.split_seconds)}</span>
                    <span>{s.spm} spm</span>
                    {s.rpe && <span>RPE {s.rpe}</span>}
                  </div>
                  {s.notes && <p className="mt-1 text-xs text-slate-500">{s.notes}</p>}
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-mono font-bold text-teal-400">{formatTime(s.time_seconds)}</p>
                  <p className="text-xs text-slate-500">{shortDate(s.created_at)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
