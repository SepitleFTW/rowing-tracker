'use client'

import { useRef, useState } from 'react'
import { ExtractedSessionData } from '@/lib/types'

interface PhotoCaptureProps {
  onExtracted: (data: ExtractedSessionData, previewUrl: string) => void
  onSkip: () => void
}

export default function PhotoCapture({ onExtracted, onSkip }: PhotoCaptureProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(file: File) {
    setError(null)
    const reader = new FileReader()
    reader.onload = async (e) => {
      const dataUrl = e.target?.result as string
      setPreview(dataUrl)
      await extract(dataUrl, file.type)
    }
    reader.readAsDataURL(file)
  }

  async function extract(dataUrl: string, mimeType: string) {
    setLoading(true)
    try {
      const base64 = dataUrl.split(',')[1]
      const res = await fetch('/api/extract-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64, mediaType: mimeType }),
      })
      if (!res.ok) throw new Error('Extraction failed')
      const data: ExtractedSessionData = await res.json()
      onExtracted(data, dataUrl)
    } catch {
      setError('Could not read the monitor. Please try again or enter manually.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 py-6">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) handleFile(file)
        }}
      />

      {preview ? (
        <div className="relative w-full max-w-sm overflow-hidden rounded-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="PM5 capture" className="w-full rounded-xl object-cover" />
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-slate-950/80">
              <svg className="h-8 w-8 animate-spin text-teal-400" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              <p className="text-sm text-slate-300">Reading monitor…</p>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex h-48 w-full max-w-sm flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-700 bg-slate-900 transition-colors hover:border-teal-500 hover:bg-slate-800"
        >
          <svg className="h-12 w-12 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
          <div className="text-center">
            <p className="font-semibold text-slate-200">Photograph PM5 screen</p>
            <p className="mt-0.5 text-xs text-slate-400">Tap to open camera or upload photo</p>
          </div>
        </button>
      )}

      {error && (
        <div className="w-full max-w-sm rounded-lg border border-red-800 bg-red-950/50 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="flex w-full max-w-sm gap-3">
        {preview && !loading && (
          <button
            type="button"
            onClick={() => {
              setPreview(null)
              setError(null)
              if (inputRef.current) inputRef.current.value = ''
            }}
            className="flex-1 rounded-lg border border-slate-700 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800"
          >
            Retake photo
          </button>
        )}
        <button
          type="button"
          onClick={onSkip}
          className="flex-1 rounded-lg border border-slate-700 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800"
        >
          Enter manually
        </button>
      </div>
    </div>
  )
}
