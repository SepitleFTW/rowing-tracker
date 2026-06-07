'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { Athlete, Session } from '@/lib/types'
import { daysSince, formatTime, distanceLabel } from '@/lib/utils'

type Tab = 'all' | 'erg' | 'water' | 'pbs'

interface AthleteWithMeta extends Athlete {
  lastSession?: Session
  pb2k?: number
}

export default function RosterPage() {
  const [athletes, setAthletes] = useState<AthleteWithMeta[]>([])
  const [tab, setTab] = useState<Tab>('all')
  const [showAdd, setShowAdd] = useState(false)
  const [newAthlete, setNewAthlete] = useState({ name: '', school: '', age_group: 'Junior', gender: 'M', pin: '' })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    const { data: athleteData } = await supabase.from('athletes').select('*').order('name')
    if (!athleteData) { setLoading(false); return }

    const enriched: AthleteWithMeta[] = await Promise.all(
      athleteData.map(async (a) => {
        const { data: sessions } = await supabase
          .from('sessions')
          .select('*')
          .eq('athlete_id', a.id)
          .order('created_at', { ascending: false })
          .limit(1)

        const { data: pb2kData } = await supabase
          .from('sessions')
          .select('time_seconds')
          .eq('athlete_id', a.id)
          .eq('distance_m', 2000)
          .order('time_seconds')
          .limit(1)

        return {
          ...a,
          lastSession: sessions?.[0] ?? undefined,
          pb2k: pb2kData?.[0]?.time_seconds ?? undefined,
        }
      })
    )
    setAthletes(enriched)
    setLoading(false)
  }

  async function addAthlete(e: React.FormEvent) {
    e.preventDefault()
    const { error } = await supabase.from('athletes').insert({
      name: newAthlete.name,
      school: newAthlete.school,
      age_group: newAthlete.age_group,
      gender: newAthlete.gender,
      pin: newAthlete.pin || null,
    })
    if (!error) {
      setShowAdd(false)
      setNewAthlete({ name: '', school: '', age_group: 'Junior', gender: 'M', pin: '' })
      load()
    }
  }

  async function removeAthlete(id: string) {
    if (!confirm('Remove this athlete and all their sessions?')) return
    await supabase.from('sessions').delete().eq('athlete_id', id)
    await supabase.from('athletes').delete().eq('id', id)
    setAthletes((prev) => prev.filter((a) => a.id !== id))
  }

  const filtered = athletes.filter((a) => {
    if (tab === 'erg') return a.lastSession?.session_type === 'erg'
    if (tab === 'water') return a.lastSession?.session_type === 'water'
    if (tab === 'pbs') return !!a.pb2k
    return true
  })

  const TABS: { key: Tab; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'erg', label: 'Erg' },
    { key: 'water', label: 'Water' },
    { key: 'pbs', label: 'PBs' },
  ]

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Roster</h1>
        <button
          onClick={() => setShowAdd(true)}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-500 text-slate-950 hover:bg-teal-400"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="h-5 w-5">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>

      {/* Filter tabs */}
      <div className="mb-4 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              tab === t.key ? 'bg-teal-500 text-slate-950' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-900" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <p className="text-4xl">🚣</p>
          <p className="text-slate-400">No athletes yet. Add one to get started.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => {
            const days = a.lastSession ? daysSince(a.lastSession.created_at) : null
            return (
              <div key={a.id} className="group relative">
                <Link
                  href={`/roster/${a.id}`}
                  className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 transition-colors hover:border-teal-500/40"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-500/10 text-sm font-bold text-teal-400">
                    {a.name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-semibold text-slate-100">{a.name}</p>
                      {a.pb2k && (
                        <span className="shrink-0 rounded bg-amber-900/50 px-1.5 py-0.5 text-[10px] font-bold text-amber-400">
                          PB
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-slate-400">{a.school} · {a.age_group} · {a.gender}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    {a.pb2k && (
                      <p className="font-mono text-sm font-bold text-teal-400">{formatTime(a.pb2k)}</p>
                    )}
                    {days !== null && (
                      <p className="text-xs text-slate-500">{days === 0 ? 'today' : `${days}d ago`}</p>
                    )}
                  </div>
                </Link>
                <button
                  onClick={() => removeAthlete(a.id)}
                  className="absolute right-2 top-2 hidden rounded-full p-1 text-slate-600 hover:text-red-400 group-hover:block"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Add athlete modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-4 backdrop-blur-sm sm:items-center">
          <form
            onSubmit={addAthlete}
            className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Add athlete</h2>
              <button type="button" onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-200">
                ✕
              </button>
            </div>

            {[
              { key: 'name', label: 'Full name', placeholder: 'Sarah van der Berg' },
              { key: 'school', label: 'School / Club', placeholder: 'Affies' },
            ].map((f) => (
              <div key={f.key}>
                <label className="mb-1 block text-xs font-medium text-slate-400">{f.label}</label>
                <input
                  required
                  value={newAthlete[f.key as 'name' | 'school']}
                  onChange={(e) => setNewAthlete((p) => ({ ...p, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-teal-500"
                />
              </div>
            ))}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">Age group</label>
                <select
                  value={newAthlete.age_group}
                  onChange={(e) => setNewAthlete((p) => ({ ...p, age_group: e.target.value }))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-teal-500"
                >
                  <option>Junior</option>
                  <option>Open</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">Gender</label>
                <select
                  value={newAthlete.gender}
                  onChange={(e) => setNewAthlete((p) => ({ ...p, gender: e.target.value }))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-teal-500"
                >
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">PIN (optional)</label>
              <input
                type="text"
                inputMode="numeric"
                value={newAthlete.pin}
                onChange={(e) => setNewAthlete((p) => ({ ...p, pin: e.target.value }))}
                placeholder="4–6 digit PIN"
                maxLength={6}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-teal-500"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-teal-500 py-3 text-sm font-bold text-slate-950 hover:bg-teal-400"
            >
              Add athlete
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
