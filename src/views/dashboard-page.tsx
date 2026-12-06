import { useEffect, useId, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  Banknote,
  CalendarClock,
  ClipboardCheck,
  FileWarning,
  GraduationCap,
  Medal,
  Megaphone,
  Plus,
  Receipt,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ChartCard,
  ChartLegend,
  ChartTooltip,
  chartAxisProps,
  chartGridProps,
} from '@/components/shared/chart-chrome'
import { DashboardSkeleton } from '@/components/shared/loading-state'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/contexts/auth-context'
import type { AcademicLevelRow } from '@/lib/academic-performance'
import { dailyEducationQuote } from '@/lib/daily-quote'
import type { BestStudentRow, DashboardHighlights } from '@/lib/dashboard-highlights'
import { catalogService, dashboardService, USE_SERVER_API } from '@/services/api'
import { USE_MOCK_API } from '@/services/api/client'
import { notify } from '@/lib/notify'
import { canAccessPath, hasFullConsoleAccess } from '@/lib/roles'
import { cn, formatCurrency, formatDateTime } from '@/lib/utils'
import type { Announcement, DashboardStats, Payment } from '@/types'

const emptyStats: DashboardStats = {
  totalStudents: 0,
  totalTeachers: 0,
  maleStudents: 0,
  femaleStudents: 0,
  todayAttendancePct: 0,
  outstandingFees: 0,
  feesCollected: 0,
  pendingResults: 0,
}

const allQuickActions = [
  { label: 'Add student', to: '/students', icon: Plus },
  { label: 'Take attendance', to: '/attendance', icon: ClipboardCheck },
  { label: 'Record payment', to: '/fees', icon: Wallet },
  { label: 'Publish results', to: '/results', icon: FileWarning },
]

const upcoming = [
  { title: 'Term 2 Mid assessments', when: 'Mon 22 Sep', place: 'All forms' },
  { title: 'Parent conference', when: 'Thu 25 Sep', place: 'Main hall' },
]

const dashboardFeedItemClass =
  'min-h-[4.25rem] rounded-lg border border-border/70 px-2.5 py-2'

const feedIconTone = {
  primary: 'bg-primary/12 text-primary',
  accent: 'bg-accent/12 text-accent',
  success: 'bg-success/12 text-success',
  warning: 'bg-warning/12 text-warning',
} as const

function FeedIcon({
  icon: Icon,
  tone,
  size = 'md',
}: {
  icon: LucideIcon
  tone: keyof typeof feedIconTone
  size?: 'sm' | 'md'
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg',
        size === 'md' ? 'h-8 w-8' : 'h-7 w-7 rounded-md',
        feedIconTone[tone],
      )}
    >
      <Icon className={size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
    </span>
  )
}

function SoftStat({
  label,
  value,
  icon: Icon,
  wash,
  iconWash,
}: {
  label: string
  value: string
  icon: LucideIcon
  wash: string
  iconWash: string
}) {
  return (
    <div className={cn('flex items-center justify-between rounded-2xl px-4 py-4', wash)}>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-300">{label}</p>
        <p className="mt-1 truncate text-2xl font-semibold tracking-tight text-slate-800 dark:text-slate-50">
          {value}
        </p>
      </div>
      <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full', iconWash)}>
        <Icon className="h-5 w-5" />
      </span>
    </div>
  )
}

function FeedCard({
  title,
  icon,
  tone,
  children,
  action,
}: {
  title: string
  icon: LucideIcon
  tone: keyof typeof feedIconTone
  children: ReactNode
  action: ReactNode
}) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex shrink-0 flex-row items-center justify-between space-y-0 gap-2 p-3.5 pb-2">
        <CardTitle className="flex items-center gap-2.5 text-base">
          <FeedIcon icon={icon} tone={tone} />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-2 p-3.5 pt-0">
        <div className="flex flex-1 flex-col gap-2">{children}</div>
        {action}
      </CardContent>
    </Card>
  )
}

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

export function DashboardPage() {
  const { user, permissions } = useAuth()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [levels, setLevels] = useState<AcademicLevelRow[]>([])
  const [highlights, setHighlights] = useState<DashboardHighlights>({
    students: [],
    subjects: [],
    classBoards: [],
  })
  const [payments, setPayments] = useState<Payment[]>([])
  const [activities, setActivities] = useState<
    { id: string; title: string; detail: string; at: string }[]
  >([])
  const [announcements, setAnnouncements] = useState<Announcement[]>([])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const [s, levelsRows, spotlight, pay, act, an] = await Promise.all([
          dashboardService.getStats(),
          dashboardService.getAcademicLevels(),
          dashboardService.getHighlights(),
          dashboardService.getRecentPayments(),
          dashboardService.getRecentActivities(),
          catalogService.getAnnouncements(),
        ])
        if (!mounted) return
        setStats(s)
        setLevels(levelsRows)
        setHighlights(spotlight)
        setPayments(pay.slice(0, 2))
        setActivities(act.slice(0, 3))
        setAnnouncements(an.filter((x) => x.status === 'PUBLISHED').slice(0, 2))
      } catch (err) {
        console.error(err)
        if (mounted) {
          setStats(emptyStats)
          setLevels([])
          setHighlights({ students: [], subjects: [], classBoards: [] })
          setPayments([])
          setActivities([])
          setAnnouncements([])
        }
        notify.error(
          'Could not load dashboard',
          USE_SERVER_API || USE_MOCK_API
            ? err instanceof Error
              ? err.message
              : 'Check your sign-in and server logs, then try again.'
            : 'Client Firestore mode is enabled, but the security rules intentionally block direct data access. Set NEXT_PUBLIC_USE_CLIENT_FIRESTORE=false to use the server API. Do not open the Firestore rules.',
        )
      } finally {
        if (mounted) setLoading(false)
      }
    })()
    return () => {
      mounted = false
    }
  }, [])

  if (loading || !stats) return <DashboardSkeleton />

  const role = user?.role
  const isAdminView = role ? hasFullConsoleAccess(role) : false
  const canFees = role ? canAccessPath(role, '/fees', permissions) : false
  const canAudit = role ? canAccessPath(role, '/audit-logs', permissions) : false
  const canTeachers = role ? canAccessPath(role, '/teachers', permissions) : false
  const quickActions = allQuickActions.filter((action) =>
    role ? canAccessPath(role, action.to, permissions) : false,
  )
  const maleStudents = stats.maleStudents || 0
  const femaleStudents = stats.femaleStudents || 0
  const genderKnown = maleStudents + femaleStudents > 0

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <SoftStat
          label="Students"
          value={stats.totalStudents.toLocaleString()}
          icon={GraduationCap}
          wash="bg-[#efe8ff] dark:bg-violet-950/50"
          iconWash="bg-white text-[#7c3aed] dark:bg-violet-900/80"
        />
        {canTeachers ? (
          <SoftStat
            label="Teachers"
            value={stats.totalTeachers.toLocaleString()}
            icon={Users}
            wash="bg-[#e7f3ff] dark:bg-sky-950/50"
            iconWash="bg-white text-[#2563eb] dark:bg-sky-900/80"
          />
        ) : null}
        <SoftStat
          label="Today's attendance"
          value={`${stats.todayAttendancePct}%`}
          icon={ClipboardCheck}
          wash="bg-[#fff1e6] dark:bg-orange-950/40"
          iconWash="bg-white text-[#ea580c] dark:bg-orange-900/80"
        />
        {canFees ? (
          <SoftStat
            label="Fees collected"
            value={formatCurrency(stats.feesCollected)}
            icon={Banknote}
            wash="bg-[#e8f8ee] dark:bg-emerald-950/40"
            iconWash="bg-white text-[#059669] dark:bg-emerald-900/80"
          />
        ) : (
          <SoftStat
            label="Pending results"
            value={String(stats.pendingResults)}
            icon={FileWarning}
            wash="bg-[#e8f8ee] dark:bg-emerald-950/40"
            iconWash="bg-white text-[#059669] dark:bg-emerald-900/80"
          />
        )}
      </div>

      {quickActions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {quickActions.map((action) => {
            const Icon = action.icon
            return (
              <Button key={action.to} variant="outline" size="sm" className="h-8 rounded-full" asChild>
                <Link to={action.to}>
                  <Icon />
                  {action.label}
                </Link>
              </Button>
            )
          })}
        </div>
      )}

      <div className="grid gap-3 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title="Academic performance"
          description="Primary, high school, and A-Level. Each learner is counted once from the latest released term."
          legend={
            <ChartLegend
              className="justify-end"
              items={[
                { label: 'Credit', color: '#14b8a6' },
                { label: 'Pass', color: '#38bdf8' },
                { label: 'Fail', color: '#fb7185' },
              ]}
            />
          }
        >
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={levels} margin={{ top: 12, right: 8, left: 0, bottom: 0 }} barGap={6}>
                <defs>
                  <linearGradient id="levelCredit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.95} />
                    <stop offset="70%" stopColor="#14b8a6" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="levelPass" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.95} />
                    <stop offset="70%" stopColor="#38bdf8" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="levelFail" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fb7185" stopOpacity={0.95} />
                    <stop offset="70%" stopColor="#fb7185" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...chartGridProps} />
                <XAxis dataKey="level" {...chartAxisProps} dy={6} />
                <YAxis {...chartAxisProps} width={32} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(14, 165, 233, 0.05)' }}
                  content={<ChartTooltip valueFormatter={(v) => `${v} learners`} />}
                />
                <Bar dataKey="credit" name="Credit" fill="url(#levelCredit)" radius={[12, 12, 4, 4]} maxBarSize={28} />
                <Bar dataKey="pass" name="Pass" fill="url(#levelPass)" radius={[12, 12, 4, 4]} maxBarSize={28} />
                <Bar dataKey="fail" name="Fail" fill="url(#levelFail)" radius={[12, 12, 4, 4]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="px-2 pb-1 text-[11px] leading-relaxed text-muted-foreground">
            Credit is a strong pass: A–C, or units 7–9. Pass is D–E, or units 4–6. Fail is U, F, O, or units 1–3.
          </p>
        </ChartCard>

        <ChartCard
          className="shadow-[0_22px_48px_-28px_rgba(91,33,182,0.65)]"
          title="Students"
        >
          <div className="relative h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={
                    genderKnown
                      ? [
                          { name: 'Male', value: maleStudents },
                          { name: 'Female', value: femaleStudents },
                        ]
                      : [
                          { name: 'Male', value: 1 },
                          { name: 'Female', value: 1 },
                        ]
                  }
                  dataKey="value"
                  nameKey="name"
                  innerRadius={62}
                  outerRadius={86}
                  startAngle={90}
                  endAngle={-270}
                  paddingAngle={4}
                  cornerRadius={16}
                  stroke="none"
                >
                  <Cell fill={genderKnown ? '#7c3aed' : '#ddd6fe'} />
                  <Cell fill={genderKnown ? '#fb923c' : '#fed7aa'} />
                </Pie>
                <Tooltip content={<ChartTooltip valueFormatter={(v) => `${v} learners`} />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-[11px] font-medium text-slate-400">Total</p>
              <p className="font-display text-2xl font-semibold tabular-nums tracking-tight text-slate-800 dark:text-slate-50">
                {stats.totalStudents.toLocaleString()}
              </p>
            </div>
          </div>
          <ChartLegend
            className="justify-center pb-1"
            items={[
              { label: 'Male', color: '#7c3aed' },
              { label: 'Female', color: '#fb923c' },
            ]}
          />
        </ChartCard>
      </div>

      <div className="grid items-start gap-3 xl:grid-cols-2">
        <Card className="border-amber-100 bg-gradient-to-b from-amber-50/80 to-white dark:border-amber-900/40 dark:from-amber-950/30 dark:to-card">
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
            {highlights.students.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">No released term results yet.</p>
            ) : highlights.students.length === 1 ? (
              <ChampionSide rows={highlights.students} align="start" />
            ) : (
              <div className="flex items-stretch">
                <ChampionSide
                  rows={highlights.students.slice(0, Math.ceil(highlights.students.length / 2))}
                  align="start"
                />
                <div className="mx-3 w-px shrink-0 bg-amber-400/80" aria-hidden />
                <ChampionSide
                  rows={highlights.students.slice(Math.ceil(highlights.students.length / 2))}
                  align="end"
                />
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

        <Card className="border-teal-100 bg-gradient-to-b from-teal-50/80 to-white dark:border-teal-900/40 dark:from-teal-950/30 dark:to-card">
          <CardHeader className="p-3.5 pb-1.5">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm font-semibold text-teal-800 dark:text-teal-200">
                Best passed subjects
              </CardTitle>
              <Medal className="h-5 w-5 shrink-0 text-amber-500" aria-hidden />
            </div>
            <p className="text-[11px] font-medium text-teal-700/80 dark:text-teal-300/80">
              Strongest pass rates, with the teacher for that subject.
            </p>
          </CardHeader>
          <CardContent className="space-y-0.5 p-3.5 pt-1">
            {highlights.subjects.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">No passed subjects in the latest term yet.</p>
            ) : (
              highlights.subjects.map((row, index) => (
                <div key={row.subject} className="flex items-center gap-2 rounded-lg px-1.5 py-1">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">{row.subject}</p>
                    <p className="truncate text-[10px] text-muted-foreground">{row.teacher}</p>
                  </div>
                  <p className="shrink-0 text-[11px] font-semibold tabular-nums text-teal-800 dark:text-teal-200">
                    {row.passRate}% passed
                  </p>
                  {index === 0 ? (
                    <Medal className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-label="Number 1" />
                  ) : (
                    <span className="w-3.5 shrink-0" />
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 text-center shadow-sm dark:border-border dark:bg-card">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">Daily quote</p>
        <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">{dailyEducationQuote()}</p>
      </div>

      <div
        className={cn(
          'grid auto-rows-fr gap-3 lg:grid-cols-2',
          isAdminView ? 'xl:grid-cols-4' : 'xl:grid-cols-2',
        )}
      >
        <FeedCard
          title="Upcoming"
          icon={CalendarClock}
          tone="primary"
          action={
            <Button variant="outline" size="sm" className="mt-auto w-full shrink-0 justify-between" asChild>
              <Link to="/announcements">
                View more
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          }
        >
          {upcoming.slice(0, 3).map((item) => (
            <div key={item.title} className={cn('flex items-start gap-2.5', dashboardFeedItemClass)}>
              <FeedIcon icon={CalendarClock} tone="primary" size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{item.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {item.when} · {item.place}
                </p>
              </div>
            </div>
          ))}
        </FeedCard>

        <FeedCard
          title="Announcements"
          icon={Megaphone}
          tone="accent"
          action={
            <Button variant="outline" size="sm" className="mt-auto w-full shrink-0 justify-between" asChild>
              <Link to="/announcements">
                View all notices
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          }
        >
          {announcements.map((a) => (
            <div key={a.id} className={cn('flex items-start gap-2.5', dashboardFeedItemClass)}>
              <FeedIcon icon={Megaphone} tone="accent" size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{a.title}</p>
                <p className="line-clamp-2 text-xs text-muted-foreground">{a.body}</p>
              </div>
            </div>
          ))}
        </FeedCard>

        {canFees && (
          <FeedCard
            title="Recent Payments"
            icon={Receipt}
            tone="success"
            action={
              <Button variant="outline" size="sm" className="mt-auto w-full shrink-0 justify-between" asChild>
                <Link to="/fees">
                  Open fee ledger
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            }
          >
            {payments.map((p) => (
              <div key={p.id} className={cn('flex items-center gap-2.5', dashboardFeedItemClass)}>
                <FeedIcon icon={Banknote} tone="success" size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{p.receiptNumber}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {formatDateTime(p.paidAt)} · {p.method}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold">{formatCurrency(p.amount)}</p>
                  <StatusBadge status={p.status} />
                </div>
              </div>
            ))}
          </FeedCard>
        )}

        {canAudit && (
          <FeedCard
            title="Recent Activities"
            icon={Activity}
            tone="warning"
            action={
              <Button variant="outline" size="sm" className="mt-auto w-full shrink-0 justify-between" asChild>
                <Link to="/audit-logs">
                  View more
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            }
          >
            {activities.map((a) => (
              <div key={a.id} className={cn('flex items-start gap-2.5', dashboardFeedItemClass)}>
                <FeedIcon icon={Activity} tone="warning" size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{a.title}</p>
                  <p className="line-clamp-2 text-xs text-muted-foreground">
                    {a.detail} · {formatDateTime(a.at)}
                  </p>
                </div>
              </div>
            ))}
          </FeedCard>
        )}
      </div>
    </div>
  )
}
