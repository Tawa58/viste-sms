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
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-700">
            Latest released term
          </p>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-amber-950 dark:text-amber-100">
            Best students by class
          </h2>
          <p className="text-sm text-muted-foreground">
            Five learners in each class, with the number of A, B, and C grades.
          </p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link to="/dashboard">
            <ArrowLeft className="h-3.5 w-3.5" />
            Dashboard
          </Link>
        </Button>
      </div>

      {boards.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-amber-200 bg-amber-50/40 px-4 py-10 text-center text-sm text-muted-foreground">
          No released term results yet.
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {boards.map((board) => (
            <section
              key={board.className}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-border dark:bg-card"
            >
              <div className="flex items-center justify-between bg-gradient-to-r from-amber-50 to-white px-4 py-2.5 dark:from-amber-950/40 dark:to-card">
                <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-100">{board.className}</h3>
                <span className="text-[10px] font-medium uppercase tracking-wide text-amber-700/70">
                  Top {board.students.length}
                </span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-border">
                <div className="grid grid-cols-[1.5rem_1fr_3.2rem_repeat(3,2rem)] items-center gap-2 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  <span>#</span>
                  <span>Student</span>
                  <span className="text-right">Avg</span>
                  {LETTERS.map((letter) => (
                    <span key={letter.label} className="text-center">
                      {letter.label}
                    </span>
                  ))}
                </div>
                {board.students.map((student, index) => (
                  <div
                    key={`${board.className}-${student.name}-${index}`}
                    className="grid grid-cols-[1.5rem_1fr_3.2rem_repeat(3,2rem)] items-center gap-2 px-4 py-2"
                  >
                    <span className="text-xs font-semibold tabular-nums text-slate-400">
                      {index === 0 ? (
                        <Medal className="h-3.5 w-3.5 text-amber-500" aria-label="Number 1" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <p className="truncate text-sm text-slate-800 dark:text-slate-100">{student.name}</p>
                    <p className="text-right text-xs font-semibold tabular-nums">{student.average}%</p>
                    {LETTERS.map((letter) => (
                      <span
                        key={letter.label}
                        className={cn(
                          'rounded-full px-1 py-0.5 text-center text-[11px] font-semibold tabular-nums',
                          letter.className,
                        )}
                      >
                        {student[letter.key]}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
