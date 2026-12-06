import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { BestStudentRow } from '@/lib/dashboard-highlights'
import { cn } from '@/lib/utils'
import { dashboardService } from '@/services/api'

function FirstPlaceMedal({ className }: { className?: string }) {
  const rawId = useId().replace(/:/g, '')
  const face = `gold-face-${rawId}`
  const rim = `gold-rim-${rawId}`
  return (
    <svg viewBox="0 0 40 48" className={className} role="img" aria-label="1st place">
      <defs>
        <linearGradient id={rim} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff7d6" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={face} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="48%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <path d="M13 1.5h6.2L21 16h-9.2z" fill="#dc2626" />
      <path d="M20.8 1.5H27L28.2 16H19.6z" fill="#1d4ed8" />
      <path d="M16.2 1.5h3.6L20.4 14h-5.2z" fill="#f87171" />
      <path d="M20.2 1.5h3.6l.6 12.5h-5.2z" fill="#60a5fa" />
      <circle cx="20" cy="31" r="12.2" fill={`url(#${rim})`} />
      <circle cx="20" cy="31" r="9.4" fill={`url(#${face})`} />
      <circle cx="20" cy="31" r="7.1" fill="none" stroke="#fff7d6" strokeWidth="0.9" />
      <text
        x="20"
        y="35.2"
        textAnchor="middle"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
        fontSize="12"
        fontWeight="700"
        fill="#92400e"
      >
        1
      </text>
    </svg>
  )
}

function ChampionSide({
  rows,
  align,
}: {
  rows: BestStudentRow[]
  align: 'start' | 'end'
}) {
  return (
    <div className="min-w-0 flex-1 space-y-1">
      {rows.map((row) => (
        <div
          key={`${row.className}-${row.name}`}
          className={cn(
            'flex items-center gap-1.5',
            align === 'end' ? 'justify-end' : 'justify-start',
          )}
        >
          {align === 'end' ? (
            <p className="shrink-0 text-[11px] font-semibold tabular-nums text-slate-700 dark:text-slate-200">
              {row.average}%
            </p>
          ) : null}
          <div className={cn('min-w-0', align === 'end' ? 'text-right' : 'text-left')}>
            <p className="truncate text-[11px] font-medium leading-tight text-slate-800 dark:text-slate-100">
              {row.name}
            </p>
            <p className="truncate text-[10px] leading-tight text-amber-700/80">{row.className}</p>
          </div>
          {align === 'start' ? (
            <p className="shrink-0 text-[11px] font-semibold tabular-nums text-slate-700 dark:text-slate-200">
              {row.average}%
            </p>
          ) : null}
        </div>
      ))}
    </div>
  )
}

export function ClassChampionsCard({
  students,
  className,
}: {
  students?: BestStudentRow[]
  className?: string
}) {
  const [fetched, setFetched] = useState<BestStudentRow[] | null>(null)

  useEffect(() => {
    if (students) return
    let mounted = true
    dashboardService
      .getHighlights()
      .then((highlights) => {
        if (mounted) setFetched(highlights.students)
      })
      .catch(() => {
        if (mounted) setFetched([])
      })
    return () => {
      mounted = false
    }
  }, [students])

  const rows = students ?? fetched
  const loading = rows == null

  return (
    <Card
      className={cn(
        'border-amber-100 bg-gradient-to-b from-amber-50/80 to-white dark:border-amber-900/40 dark:from-amber-950/30 dark:to-card',
        className,
      )}
    >
      <CardHeader className="p-3.5 pb-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="text-sm font-semibold text-amber-800 dark:text-amber-200">
              Best performing students
            </CardTitle>
            <p className="text-[11px] font-medium text-amber-700/80 dark:text-amber-300/80">
              Number one in each class, from the latest released term, up to Form 6.
            </p>
          </div>
          <FirstPlaceMedal className="h-11 w-9 shrink-0" />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col p-3.5 pt-1">
        {loading ? (
          <p className="py-6 text-center text-xs text-muted-foreground">Loading class champions…</p>
        ) : rows.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">No released term results yet.</p>
        ) : rows.length === 1 ? (
          <ChampionSide rows={rows} align="start" />
        ) : (
          <div className="flex items-stretch">
            <ChampionSide rows={rows.slice(0, Math.ceil(rows.length / 2))} align="start" />
            <div className="mx-3 w-px shrink-0 bg-amber-400/80" aria-hidden />
            <ChampionSide rows={rows.slice(Math.ceil(rows.length / 2))} align="end" />
          </div>
        )}
        <Button variant="outline" size="sm" className="mt-2 w-full justify-between" asChild>
          <Link to="/dashboard/best-students">
            View more
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}
