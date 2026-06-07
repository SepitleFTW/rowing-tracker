'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { formatTime, shortDate } from '@/lib/utils'

interface DataPoint {
  date: string
  time_seconds: number
}

interface ProgressChartProps {
  data: DataPoint[]
  title?: string
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs shadow-xl">
      <p className="text-slate-400">{label}</p>
      <p className="mt-0.5 font-mono font-bold text-teal-400">{formatTime(payload[0].value)}</p>
    </div>
  )
}

export default function ProgressChart({ data, title = '2k Progress' }: ProgressChartProps) {
  if (!data.length) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-500 text-sm">
        No data yet
      </div>
    )
  }

  const chartData = data.map((d) => ({
    date: shortDate(d.date),
    time_seconds: d.time_seconds,
  }))

  // Y axis: invert so lower (faster) times appear higher
  const min = Math.min(...data.map((d) => d.time_seconds))
  const max = Math.max(...data.map((d) => d.time_seconds))
  const pad = (max - min) * 0.15 || 10

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      {title && <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>}
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis
            dataKey="date"
            tick={{ fill: '#64748b', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[min - pad, max + pad]}
            reversed
            tickFormatter={(v: number) => formatTime(v)}
            tick={{ fill: '#64748b', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} />
          <Line
            type="monotone"
            dataKey="time_seconds"
            stroke="#2dd4bf"
            strokeWidth={2.5}
            dot={{ fill: '#2dd4bf', r: 4, strokeWidth: 0 }}
            activeDot={{ r: 6, fill: '#14b8a6' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
