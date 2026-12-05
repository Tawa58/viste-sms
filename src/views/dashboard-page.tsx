import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  Banknote,
  CalendarClock,
  ClipboardCheck,
  FileWarning,
  GraduationCap,
  Megaphone,
  Plus,
  Receipt,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import {
  Area,
  AreaChart,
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
  GlowDot,
  chartAxisProps,
  chartGridProps,
} from '@/components/shared/chart-chrome'
import { DashboardSkeleton } from '@/components/shared/loading-state'
import { SchoolLogo } from '@/components/shared/school-logo'
import { StatusBadge } from '@/components/shared/status-badge'
import { FadeIn } from '@/components/shared/page-transition'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/contexts/auth-context'
import type { AcademicLevelRow } from '@/lib/academic-performance'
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

export function DashboardPage() {
  const { user, permissions } = useAuth()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [enrollment, setEnrollment] = useState<{ month: string; students: number }[]>([])
  const [fees, setFees] = useState<{ month: string; collected: number; outstanding: number }[]>([])
  const [levels, setLevels] = useState<AcademicLevelRow[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [activities, setActivities] = useState<
    { id: string; title: string; detail: string; at: string }[]
  >([])
  const [announcements, setAnnouncements] = useState<Announcement[]>([])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const [s, e, f, levelsRows, pay, act, an] = await Promise.all([
          dashboardService.getStats(),
          dashboardService.getEnrollmentTrend(),
          dashboardService.getFeeCollection(),
          dashboardService.getAcademicLevels(),
          dashboardService.getRecentPayments(),
          dashboardService.getRecentActivities(),
          catalogService.getAnnouncements(),
        ])
        if (!mounted) return
        setStats(s)
        setEnrollment(e)
        setFees(f)
        setLevels(levelsRows)
        setPayments(pay.slice(0, 2))
        setActivities(act.slice(0, 3))
        setAnnouncements(an.filter((x) => x.status === 'PUBLISHED').slice(0, 2))
      } catch (err) {
        console.error(err)
        if (mounted) {
          setStats(emptyStats)
          setEnrollment([])
          setFees([])
          setLevels([])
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
      <FadeIn>
        <div className="flex items-center gap-3">
          <SchoolLogo size="lg" className="h-14 w-14 rounded-2xl shadow-sm" />
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              Dashboard
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {isAdminView
                ? `Welcome back, ${user?.name?.split(' ')[0] ?? 'Admin'}. Viste High School.`
                : `Welcome back, ${user?.name?.split(' ')[0] ?? 'Teacher'}.`}
            </p>
          </div>
        </div>
      </FadeIn>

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

      <div className={cn('grid gap-3', canFees ? 'xl:grid-cols-2' : 'xl:grid-cols-1')}>
        {canFees && (
          <ChartCard
            title="Fee Collection"
            description="Collected vs outstanding"
            legend={
              <ChartLegend
                items={[
                  { label: 'Collected', color: '#22d3ee' },
                  { label: 'Outstanding', color: '#fb923c' },
                ]}
              />
            }
          >
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fees} margin={{ top: 12, right: 8, left: 0, bottom: 0 }} barGap={8}>
                  <defs>
                    <linearGradient id="feeCollected" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.95} />
                      <stop offset="55%" stopColor="#0891b2" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="feeOutstanding" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fb923c" stopOpacity={0.95} />
                      <stop offset="55%" stopColor="#fb923c" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid {...chartGridProps} />
                  <XAxis dataKey="month" {...chartAxisProps} dy={6} />
                  <YAxis
                    {...chartAxisProps}
                    width={40}
                    tickFormatter={(value) =>
                      Math.abs(Number(value)) >= 1000
                        ? `${Math.round(Number(value) / 1000)}k`
                        : String(value)
                    }
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(14, 165, 233, 0.05)' }}
                    content={
                      <ChartTooltip valueFormatter={(v) => formatCurrency(v)} />
                    }
                  />
                  <Bar
                    dataKey="collected"
                    name="Collected"
                    fill="url(#feeCollected)"
                    radius={[12, 12, 4, 4]}
                    maxBarSize={22}
                  />
                  <Bar
                    dataKey="outstanding"
                    name="Outstanding"
                    fill="url(#feeOutstanding)"
                    radius={[12, 12, 4, 4]}
                    maxBarSize={22}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        )}

        <ChartCard title="Student enrollment" description="Month-over-month headcount">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={enrollment} margin={{ top: 18, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="enrollmentFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.55} />
                    <stop offset="42%" stopColor="#38bdf8" stopOpacity={0.16} />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="enrollmentStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#0891b2" />
                    <stop offset="100%" stopColor="#22d3ee" />
                  </linearGradient>
                </defs>
                <CartesianGrid {...chartGridProps} />
                <XAxis dataKey="month" {...chartAxisProps} dy={6} />
                <YAxis
                  {...chartAxisProps}
                  width={36}
                  domain={[(min: number) => Math.max(0, Math.floor(min * 0.85)), (max: number) => Math.ceil(max * 1.08)]}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ stroke: '#67e8f9', strokeWidth: 1, strokeDasharray: '3 4' }}
                  content={<ChartTooltip />}
                />
                <Area
                  type="monotone"
                  dataKey="students"
                  name="Students"
                  stroke="url(#enrollmentStroke)"
                  strokeWidth={2.5}
                  fill="url(#enrollmentFill)"
                  dot={<GlowDot color="#0891b2" />}
                  activeDot={<GlowDot color="#0891b2" />}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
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
