'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Athlete, ExtractedSessionData, FieldConfidences } from '@/lib/types'
import PhotoCapture from '@/components/PhotoCapture'
import SessionForm from '@/components/SessionForm'
import { parseTime, parseSplit } from '@/lib/utils'

type Step = 'select' | 'capture' | 'form'

function buildConfidences(data: ExtractedSessionData): FieldConfidences {
  const c = data.confidence
  return {
    distance_m: data.distance_m !== null ? c : null,
    time: data.time !== null ? c : null,
    split: data.split !== null ? c : null,
    spm: data.spm !== null ? c : null,
  }
}

export default function LogPage() {
  const [athletes, setAthletes] = useState<Athlete[]>([])
  const [athleteId, setAthleteId] = useState<string>('')
  const [pin, setPin] = useState('')
  const [step, setStep] = useState<Step>('select')
  const [extracted, setExtracted] = useState<ExtractedSessionData | null>(null)
  const [confidences, setConfidences] = useState<FieldConfidences | undefined>()
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase
      .from('athletes')
      .select('*')
      .order('name')
      .then(({ data }) => setAthletes(data ?? []))
  }, [])

  const selected = athletes.find((a) => a.id === athleteId)

  function handleExtracted(data: ExtractedSessionData) {
    setExtracted(data)
    setConfidences(buildConfidences(data))
    setStep('form')
  }

  async function handleSave(formData: {
    session_type: 'erg' | 'water'
    distance_m: number
    time_seconds: number
    split_seconds: number
    spm: number
    avg_hr?: number | null
    max_hr?: number | null
    rpe?: number | null
    notes?: string
    ai_extracted: boolean
  }) {
    setError(null)

    // Optional PIN check
    if (selected?.pin && pin !== selected.pin) {
      setError('Incorrect PIN')
      return
    }

    const { error: dbErr } = await supabase.from('sessions').insert({
      athlete_id: athleteId,
      ...formData,
    })

    if (dbErr) {
      setError(dbErr.message)
      return
    }

    setSaved(true)
    setTimeout(() => {
      setSaved(false)
      setStep('select')
      setExtracted(null)
      setConfidences(undefined)
      setPin('')
    }, 2000)
  }

  if (saved) {
    return (
      <div className="flex min-h-[80vh] flex-col items-center justify-center gap-4 px-6">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-teal-500/20 text-4xl">
          ✓
        </div>
        <p className="text-xl font-bold text-teal-400">Session saved!</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <h1 className="mb-6 text-2xl font-bold text-slate-100">Log Session</h1>

      {/* Step: Select athlete */}
      {step === 'select' && (
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
              Athlete
            </label>
            <select
              value={athleteId}
              onChange={(e) => setAthleteId(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-slate-100 outline-none focus:border-teal-500 appearance-none"
            >
              <option value="">Select your name…</option>
              {athletes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} — {a.school}
                </option>
              ))}
            </select>
          </div>

          {selected?.pin && (
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
                PIN
              </label>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter your PIN"
                maxLength={6}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-slate-100 outline-none focus:border-teal-500 tracking-widest text-center text-xl"
              />
            </div>
          )}

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button
            disabled={!athleteId}
            onClick={() => setStep('capture')}
            className="w-full rounded-xl bg-teal-500 py-4 text-base font-bold text-slate-950 disabled:opacity-40 hover:bg-teal-400 transition-colors"
          >
            Continue →
          </button>
        </div>
      )}

      {/* Step: Photo capture */}
      {step === 'capture' && (
        <>
          <div className="mb-4 flex items-center gap-2">
            <button onClick={() => setStep('select')} className="text-slate-400 hover:text-slate-200">
              ←
            </button>
            <p className="text-sm text-slate-400">
              Logging for <span className="font-semibold text-slate-200">{selected?.name}</span>
            </p>
          </div>
          <PhotoCapture
            onExtracted={handleExtracted}
            onSkip={() => setStep('form')}
          />
        </>
      )}

      {/* Step: Confirm form */}
      {step === 'form' && (
        <>
          <div className="mb-4 flex items-center gap-2">
            <button
              onClick={() => { setStep('capture'); setExtracted(null); setConfidences(undefined) }}
              className="text-slate-400 hover:text-slate-200"
            >
              ←
            </button>
            <p className="text-sm text-slate-400">
              {extracted ? 'Confirm AI-extracted values' : 'Enter session details'}
              {' — '}<span className="font-semibold text-slate-200">{selected?.name}</span>
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-red-800 bg-red-950/50 p-3 text-sm text-red-300">
              {error}
            </div>
          )}

          <SessionForm
            initial={extracted ?? undefined}
            confidences={confidences}
            onSave={handleSave}
            onRetake={extracted ? () => { setStep('capture'); setExtracted(null); setConfidences(undefined) } : undefined}
          />
        </>
      )}
    </div>
  )
}
