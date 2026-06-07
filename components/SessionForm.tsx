'use client'

import { useState } from 'react'
import { FieldConfidences } from '@/lib/types'
import { formatTime, formatSplit, parseTime, parseSplit, calcSplit } from '@/lib/utils'
import RPESelector from './RPESelector'

interface FormData {
  session_type: 'erg' | 'water'
  distance_m: string
  time: string
  split: string
  spm: string
  avg_hr: string
  max_hr: string
  rpe: number | null
  notes: string
}

interface SessionFormProps {
  initial?: {
    distance_m?: number | null
    time?: string | null
    split?: string | null
    spm?: number | null
  }
  confidences?: FieldConfidences
  onSave: (data: {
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
  }) => Promise<void>
  onRetake?: () => void
}

const CONFIDENCE_BORDER: Record<string, string> = {
  high: 'border-emerald-500 ring-1 ring-emerald-500/40',
  medium: 'border-amber-500 ring-1 ring-amber-500/40',
  low: 'border-slate-600',
}

function fieldBorder(c: string | null | undefined): string {
  return CONFIDENCE_BORDER[c ?? ''] ?? 'border-slate-700'
}

function Badge({ confidence }: { confidence: string | null | undefined }) {
  if (!confidence) return null
  const styles: Record<string, string> = {
    high: 'bg-emerald-900 text-emerald-300',
    medium: 'bg-amber-900 text-amber-300',
    low: 'bg-slate-800 text-slate-400',
  }
  return (
    <span className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${styles[confidence] ?? ''}`}>
      AI {confidence}
    </span>
  )
}

export default function SessionForm({ initial, confidences, onSave, onRetake }: SessionFormProps) {
  const hasAI = !!initial

  const [form, setForm] = useState<FormData>({
    session_type: 'erg',
    distance_m: initial?.distance_m?.toString() ?? '',
    time: initial?.time ?? '',
    split: initial?.split ?? '',
    spm: initial?.spm?.toString() ?? '',
    avg_hr: '',
    max_hr: '',
    rpe: null,
    notes: '',
  })
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({})


  function set(key: keyof FormData, value: string | number | null) {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: '' }))
  }

  function validate(): boolean {
    const errs: Partial<Record<keyof FormData, string>> = {}
    if (!form.distance_m || isNaN(Number(form.distance_m))) errs.distance_m = 'Required'
    if (!form.time || !/^\d+:\d{2}\.\d$/.test(form.time)) errs.time = 'Format: m:ss.s'
    if (!form.spm || isNaN(Number(form.spm))) errs.spm = 'Required'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setSaving(true)
    try {
      const timeSeconds = parseTime(form.time)
      const distanceM = parseInt(form.distance_m)
      const splitSeconds = form.split ? parseSplit(form.split) : calcSplit(distanceM, timeSeconds)

      await onSave({
        session_type: form.session_type,
        distance_m: distanceM,
        time_seconds: timeSeconds,
        split_seconds: splitSeconds,
        spm: parseInt(form.spm),
        avg_hr: form.avg_hr ? parseInt(form.avg_hr) : null,
        max_hr: form.max_hr ? parseInt(form.max_hr) : null,
        rpe: form.rpe,
        notes: form.notes || undefined,
        ai_extracted: hasAI,
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Session type */}
      <div>
        <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
          Session Type
        </label>
        <div className="flex rounded-lg border border-slate-700 p-1">
          {(['erg', 'water'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => set('session_type', t)}
              className={`flex-1 rounded-md py-2 text-sm font-semibold capitalize transition-colors ${
                form.session_type === t
                  ? 'bg-teal-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* AI-extracted fields */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 flex items-center text-xs font-medium uppercase tracking-wider text-slate-400">
            Distance (m)
            <Badge confidence={confidences?.distance_m} />
          </label>
          <input
            type="number"
            value={form.distance_m}
            onChange={(e) => set('distance_m', e.target.value)}
            placeholder="2000"
            className={`w-full rounded-lg border bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-teal-500 ${fieldBorder(confidences?.distance_m)} ${errors.distance_m ? 'border-red-500' : ''}`}
          />
          {errors.distance_m && <p className="mt-0.5 text-xs text-red-400">{errors.distance_m}</p>}
        </div>

        <div>
          <label className="mb-1 flex items-center text-xs font-medium uppercase tracking-wider text-slate-400">
            SPM
            <Badge confidence={confidences?.spm} />
          </label>
          <input
            type="number"
            value={form.spm}
            onChange={(e) => set('spm', e.target.value)}
            placeholder="22"
            className={`w-full rounded-lg border bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-teal-500 ${fieldBorder(confidences?.spm)} ${errors.spm ? 'border-red-500' : ''}`}
          />
          {errors.spm && <p className="mt-0.5 text-xs text-red-400">{errors.spm}</p>}
        </div>

        <div>
          <label className="mb-1 flex items-center text-xs font-medium uppercase tracking-wider text-slate-400">
            Time (m:ss.s)
            <Badge confidence={confidences?.time} />
          </label>
          <input
            type="text"
            value={form.time}
            onChange={(e) => set('time', e.target.value)}
            placeholder="7:08.4"
            className={`w-full rounded-lg border bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-teal-500 ${fieldBorder(confidences?.time)} ${errors.time ? 'border-red-500' : ''}`}
          />
          {errors.time && <p className="mt-0.5 text-xs text-red-400">{errors.time}</p>}
        </div>

        <div>
          <label className="mb-1 flex items-center text-xs font-medium uppercase tracking-wider text-slate-400">
            Avg Split (/500m)
            <Badge confidence={confidences?.split} />
          </label>
          <input
            type="text"
            value={form.split}
            onChange={(e) => set('split', e.target.value)}
            placeholder="1:47.1"
            className={`w-full rounded-lg border bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-teal-500 ${fieldBorder(confidences?.split)}`}
          />
          <p className="mt-0.5 text-[10px] text-slate-500">Auto-calculated if blank</p>
        </div>
      </div>

      {/* Manual fields */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-slate-400">
            Avg HR (bpm)
          </label>
          <input
            type="number"
            value={form.avg_hr}
            onChange={(e) => set('avg_hr', e.target.value)}
            placeholder="160"
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-teal-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-slate-400">
            Max HR (bpm)
          </label>
          <input
            type="number"
            value={form.max_hr}
            onChange={(e) => set('max_hr', e.target.value)}
            placeholder="185"
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-teal-500"
          />
        </div>
      </div>

      {/* RPE */}
      <div>
        <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-slate-400">
          RPE (Rate of Perceived Exertion)
        </label>
        <RPESelector value={form.rpe} onChange={(v) => set('rpe', v)} />
      </div>

      {/* Notes */}
      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-slate-400">
          Notes
        </label>
        <textarea
          value={form.notes}
          onChange={(e) => set('notes', e.target.value)}
          placeholder="How did the session feel? Technique notes…"
          rows={3}
          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-teal-500 resize-none"
        />
      </div>

      <div className="flex gap-3 pt-2">
        {onRetake && (
          <button
            type="button"
            onClick={onRetake}
            className="flex-1 rounded-xl border border-slate-700 py-3.5 text-sm font-semibold text-slate-300 hover:bg-slate-800"
          >
            Retake photo
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="flex-1 rounded-xl bg-teal-500 py-3.5 text-sm font-bold text-slate-950 transition-opacity hover:bg-teal-400 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save session'}
        </button>
      </div>
    </form>
  )
}
