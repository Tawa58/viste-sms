import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export const chartAxisProps = {
  stroke: 'var(--muted-foreground)',
  fontSize: 11,
  tickLine: false as const,
  axisLine: false as const,
}

export const chartGridProps = {
  stroke: 'color-mix(in oklab, var(--muted-foreground) 16%, transparent)',
  strokeDasharray: '1 7',
  vertical: false as const,
}

/** Soft halo marker, like a point sitting on a pale chart. */
export function GlowDot({
  cx,
  cy,
  color = '#0891b2',
}: {
  cx?: number
  cy?: number
  color?: string
}) {
  if (cx == null || cy == null || Number.isNaN(cx) || Number.isNaN(cy)) return <g />
  return (
    <g>
      <circle cx={cx} cy={cy} r={8} fill={color} fillOpacity={0.16} />
      <circle cx={cx} cy={cy} r={3.5} fill="#ffffff" stroke={color} strokeWidth={2} />
    </g>
  )
}

type TooltipItem = {
  name?: string | number
  value?: number | string
  color?: string
}

export function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter,
}: {
  active?: boolean
  payload?: TooltipItem[]
  label?: string | number
  valueFormatter?: (value: number, name: string) => string
}) {
  if (!active || !payload?.length) return null

  return (
    <div className="rounded-xl border border-border/80 bg-card/95 px-3 py-2 shadow-elevated backdrop-blur-sm">
      {label != null && label !== '' && (
        <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">{label}</p>
      )}
      <div className="space-y-1">
        {payload.map((item, index) => {
          const value = typeof item.value === 'number' ? item.value : Number(item.value ?? 0)
          const name = String(item.name ?? '')
          return (
            <div key={`${name}-${index}`} className="flex items-center gap-2 text-xs">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: String(item.color ?? 'var(--primary)') }}
              />
              <span className="text-muted-foreground">{name}</span>
              <span className="ml-auto font-semibold tabular-nums text-foreground">
                {valueFormatter ? valueFormatter(value, name) : value.toLocaleString()}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function ChartLegend({
  items,
  className,
}: {
  items: { label: string; color: string }[]
  className?: string
}) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1', className)}>
      {items.map((item) => (
        <div
          key={item.label}
          className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground"
        >
          <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
          {item.label}
        </div>
      ))}
    </div>
  )
}

export function ChartCard({
  title,
  description,
  legend,
  children,
  className,
}: {
  title: string
  description?: string
  legend?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_12px_32px_-22px_rgba(19,74,102,0.45)] dark:border-border dark:bg-card',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 px-4 pb-1 pt-3.5">
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold tracking-tight">{title}</h3>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
        {legend}
      </div>
      <div className="px-2 pb-3 pt-1 sm:px-3">{children}</div>
    </div>
  )
}
