'use client'

const RPE_COLORS: Record<number, string> = {
  1: 'bg-emerald-600',
  2: 'bg-emerald-500',
  3: 'bg-green-500',
  4: 'bg-lime-500',
  5: 'bg-yellow-500',
  6: 'bg-amber-500',
  7: 'bg-orange-500',
  8: 'bg-orange-600',
  9: 'bg-red-500',
  10: 'bg-red-700',
}

interface RPESelectorProps {
  value: number | null
  onChange: (v: number) => void
}

export default function RPESelector({ value, onChange }: RPESelectorProps) {
  return (
    <div className="flex gap-1.5">
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
        const selected = value === n
        return (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`flex-1 rounded-lg py-2.5 text-sm font-bold transition-all ${
              selected
                ? `${RPE_COLORS[n]} text-white shadow-lg scale-105`
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            {n}
          </button>
        )
      })}
    </div>
  )
}
