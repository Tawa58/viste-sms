import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Medal } from 'lucide-react'
import { DashboardSkeleton } from '@/components/shared/loading-state'
import { Button } from '@/components/ui/button'
import { dashboardService } from '@/services/api'
import type { ClassBoard } from '@/lib/dashboard-highlights'
import { cn } from '@/lib/utils'

const LETTERS = [
  { key: 'as' as const, label: 'A', className: 'bg-amber-100 text-amber-800' },
  { key: 'bs' as const, label: 'B', className: 'bg-sky-100 text-sky-800' },
  { key: 'cs' as const, label: 'C', className: 'bg-emerald-100 text-emerald-800' },
]

export function BestStudentsPage() {
  const [boards, setBoards] = useState<ClassBoard[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    dashboardService
      .getHighlights()
      .then((highlights) => {
        if (mounted) setBoards(highlights.classBoards ?? [])
      })
      .catch(() => {
        if (mounted) setBoards([])
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  if (loading) return <DashboardSkeleton />

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-amber-950 dark:text-amber-100">
            Best students by class
          </h2>
          <p className="text-[11px] text-amber-800/70">
            Top five in each class, with A, B, and C counts from the latest released term.
          </p>
        </div>
        <Button variant="outline" size="sm" className="h-7 px-2 text-xs" asChild>
          <Link to="/dashboard">
            <ArrowLeft className="h-3 w-3" />
            Dashboard
          </Link>
        </Button>
      </div>

      {boards.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-200 bg-amber-50/40 px-3 py-6 text-center text-xs text-muted-foreground">
          No released term results yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {boards.map((board) => (
            <section
              key={board.className}
              className="overflow-hidden rounded-lg border border-amber-100 bg-white dark:border-amber-900/40 dark:bg-card"
            >
              <div className="flex items-center justify-between gap-2 bg-amber-50/80 px-2 py-1 dark:bg-amber-950/30">
                <h3 className="truncate text-[11px] font-semibold leading-tight text-amber-900 dark:text-amber-100">
                  {board.className}
                </h3>
                <Medal className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-label="1st place" />
              </div>
              <div className="flex items-center gap-1.5 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                <span className="w-3 shrink-0">#</span>
                <span className="min-w-0 flex-1">Student</span>
                <span className="w-8 text-right">Avg</span>
                <span className="w-[3.1rem] text-center">A B C</span>
              </div>
              <ul>
                {board.students.map((student, index) => (
                  <li
                    key={`${board.className}-${student.name}-${index}`}
                    className="flex items-center gap-1.5 border-t border-slate-100 px-2 py-0.5 dark:border-border"
                  >
                    <span className="flex w-3 shrink-0 justify-center text-[10px] font-semibold tabular-nums text-slate-400">
                      {index === 0 ? (
                        <Medal className="h-3 w-3 text-amber-500" aria-label="Number 1" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <span className="flex min-w-0 flex-1 items-center gap-1">
                      <p className="truncate text-[11px] leading-4 text-slate-800 dark:text-slate-100">
                        {student.name}
                      </p>
                      <span className="shrink-0 text-[11px] font-semibold tabular-nums leading-4">
                        {student.average}%
                      </span>
                    </span>
                    <span className="flex w-[3.1rem] shrink-0 justify-between">
                      {LETTERS.map((letter) => (
                        <span
                          key={letter.label}
                          className={cn(
                            'inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-0.5 text-[9px] font-semibold tabular-nums leading-none',
                            letter.className,
                          )}
                        >
                          {student[letter.key]}
                        </span>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
