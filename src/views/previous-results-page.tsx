import { useEffect, useMemo, useState } from 'react'
import { History } from 'lucide-react'
import { EmptyState } from '@/components/shared/empty-state'
import { PageHeader } from '@/components/shared/page-header'
import { SearchInput } from '@/components/shared/search-input'
import { TableSkeleton } from '@/components/shared/loading-state'
import { useAuth } from '@/contexts/auth-context'
import type { PreviousResultsView } from '@/lib/previous-term-results'
import { fullName } from '@/lib/utils'
import { catalogService, studentService } from '@/services/api'
import type { Student } from '@/types'

export function PreviousResultsPage() {
  const { user } = useAuth()
  const own = user?.role === 'STUDENT'
  const [query, setQuery] = useState('')
  const [directory, setDirectory] = useState<Student[]>([])
  const [picked, setPicked] = useState<Student | null>(null)
  const [loading, setLoading] = useState(own)
  const [view, setView] = useState<PreviousResultsView | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (own) return
    let mounted = true
    studentService
      .list()
      .then((rows) => {
        if (mounted) setDirectory(rows)
      })
      .catch(() => {
        if (mounted) setDirectory([])
      })
    return () => {
      mounted = false
    }
  }, [own])

  useEffect(() => {
    if (!own || !catalogService.getPreviousResults) return
    let mounted = true
    setLoading(true)
    catalogService
      .getPreviousResults()
      .then((result) => {
        if (mounted) setView(result)
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Could not load previous results')
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [own])

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 2) return []
    return directory
      .filter((student) => {
        const name = fullName(student).toLowerCase()
        return (
          name.includes(q) ||
          student.studentNumber.toLowerCase().includes(q) ||
          student.admissionNumber.toLowerCase().includes(q)
        )
      })
      .slice(0, 8)
  }, [directory, query])

  async function openStudent(student: Student) {
    if (!catalogService.getPreviousResults) return
    setPicked(student)
    setLoading(true)
    setError('')
    try {
      setView(await catalogService.getPreviousResults(student.id))
    } catch (err) {
      setView(null)
      setError(err instanceof Error ? err.message : 'Could not load previous results')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Previous results"
        description="End of term results from earlier classes and grades. Each year shows Term 1, Term 2, and Term 3. Daily and monthly marks are not on this page. The student number stays the same."
        breadcrumbs={[{ label: 'Home', to: '/dashboard' }, { label: 'Previous results' }]}
      />

      {own ? null : (
        <div className="space-y-2 rounded-2xl border border-border/70 bg-card p-4 shadow-card">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search a learner by name or student number…"
          />
          {matches.length > 0 ? (
            <ul className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border">
              {matches.map((student) => (
                <li key={student.id}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-muted/50"
                    onClick={() => void openStudent(student)}
                  >
                    <span className="font-medium">{fullName(student)}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {student.studentNumber}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : query.trim().length >= 2 ? (
            <p className="text-sm text-muted-foreground">No learner matches that search.</p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Type at least two letters, then open a learner. The list stays closed until then.
            </p>
          )}
        </div>
      )}

      {loading ? <TableSkeleton rows={4} message="Loading end of term results…" /> : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {!loading && view?.locked ? (
        <EmptyState
          icon={History}
          title="Results are locked"
          description="These end-of-term results stay hidden until the fee balance is cleared."
        />
      ) : null}
      {!loading && view && !view.locked && view.years.length === 0 && (own || picked) ? (
        <EmptyState
          icon={History}
          title="No earlier end-of-term results"
          description="They appear here after a learner moves to the next form or grade. Daily and monthly marks stay off this page."
        />
      ) : null}
      {view && !view.locked
        ? view.years.map((year) => (
            <section key={year.academicYearId} className="space-y-3">
              <h2 className="font-display text-xl font-semibold">{year.academicYearName}</h2>
              {year.terms.map((term) => (
                <article
                  key={`${term.termId}-${term.classId}`}
                  className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-card"
                >
                  <div className="border-b border-border/70 bg-muted/30 px-4 py-3">
                    <p className="font-medium">
                      {term.termName} · {term.className}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Student number {view.studentNumber} · now in {view.currentClassName}
                    </p>
                  </div>
                  <ul className="divide-y divide-border/70">
                    {term.subjects.map((subject) => (
                      <li
                        key={subject.subject}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                      >
                        <span>
                          <span className="font-medium">{subject.subject}</span>
                          {subject.breakdown ? (
                            <span className="mt-0.5 block text-xs text-muted-foreground">
                              {subject.breakdown}
                            </span>
                          ) : null}
                        </span>
                        <span className="whitespace-nowrap text-muted-foreground">
                          {subject.maxScore > 0
                            ? `${subject.score}/${subject.maxScore} · ${subject.grade}`
                            : subject.grade}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </section>
          ))
        : null}
    </div>
  )
}
