interface StatCardProps {
  label: string
  value: string | number
  sub?: string
  accent?: boolean
}

export default function StatCard({ label, value, sub, accent }: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      <p className="mb-1 text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`text-2xl font-bold tabular-nums ${accent ? 'text-teal-400' : 'text-slate-100'}`}>
        {value}
      </p>
      {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
    </div>
  )
}
