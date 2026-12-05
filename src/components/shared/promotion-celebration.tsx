import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/auth-context'
import { useStudentPortal } from '@/contexts/student-portal-context'
import { celebrationIsPlaying, playCelebration, primeCelebrationAudio } from '@/lib/celebration-audio'
import {
  celebrationAudience,
  celebrationCopy,
  type CelebrationAudience,
} from '@/lib/celebration-copy'
import { studentPortalService } from '@/services/student-portal'
import { yearWelcomeService, type StaffYearWelcome as StaffYearWelcomeNotice } from '@/services/year-welcome'

const EMOJIS = ['👏', '🎉', '🎊', '🙌', '✨', '👏']

export function PromotionCelebration({
  open,
  audience,
  className,
  onClose,
}: {
  open: boolean
  audience: CelebrationAudience
  className?: string
  onClose: () => void
}) {
  const played = useRef(false)

  useEffect(() => {
    if (!open) {
      played.current = false
      return
    }
    function start() {
      if (played.current || celebrationIsPlaying()) {
        played.current = celebrationIsPlaying() || played.current
        return
      }
      primeCelebrationAudio()
      playCelebration()
      window.setTimeout(() => {
        if (celebrationIsPlaying()) played.current = true
      }, 250)
    }
    start()
    window.addEventListener('pointerdown', start)
    return () => {
      window.removeEventListener('pointerdown', start)
    }
  }, [open])

  if (!open) return null
  const copy = celebrationCopy(audience, className)

  const pieces = Array.from({ length: 28 }, (_, index) => ({
    id: index,
    emoji: EMOJIS[index % EMOJIS.length],
    left: `${(index * 37) % 100}%`,
    delay: `${(index % 8) * 0.18}s`,
    duration: `${3.2 + (index % 5) * 0.35}s`,
    size: `${1.6 + (index % 4) * 0.45}rem`,
  }))

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 p-4">
      <style>{`
        @keyframes viste-celebrate-pop {
          0% { transform: translateY(30vh) scale(0.3) rotate(-12deg); opacity: 0; }
          12% { opacity: 1; }
          100% { transform: translateY(-115vh) scale(1.15) rotate(18deg); opacity: 0; }
        }
      `}</style>
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        {pieces.map((piece) => (
          <span
            key={piece.id}
            className="absolute bottom-0"
            style={{
              left: piece.left,
              fontSize: piece.size,
              animation: `viste-celebrate-pop ${piece.duration} linear ${piece.delay} infinite`,
            }}
          >
            {piece.emoji}
          </span>
        ))}
      </div>
      <div className="relative z-10 w-full max-w-lg rounded-3xl border border-white/30 bg-card px-6 py-8 text-center shadow-2xl">
        <p className="text-4xl" aria-hidden>
          👏 🎉 👏
        </p>
        <h2 className="mt-3 font-display text-3xl font-semibold">{copy.title}</h2>
        <p className="mt-3 text-base text-muted-foreground">{copy.body}</p>
        <p className="mt-2 text-sm text-muted-foreground">{copy.note}</p>
        <Button className="mt-6" onClick={onClose}>
          Continue
        </Button>
      </div>
    </div>
  )
}

/** First sign-in after a learner moves up a class. */
export function StudentPromotionWelcome() {
  const { data, reload } = useStudentPortal()
  const welcome = data?.promotionWelcome
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setOpen(Boolean(welcome))
  }, [welcome])

  if (!welcome) return null
  return (
    <PromotionCelebration
      open={open}
      audience="student"
      className={welcome.className}
      onClose={() => {
        setOpen(false)
        void studentPortalService.acknowledgePromotion().finally(() => {
          void reload()
        })
      }}
    />
  )
}

/** First sign-in for an administrator or teacher after the school moves up a year. */
export function StaffYearWelcome() {
  const { user } = useAuth()
  const audience = celebrationAudience(user?.role)
  const [welcome, setWelcome] = useState<StaffYearWelcomeNotice | null>(null)

  useEffect(() => {
    if (audience !== 'admin' && audience !== 'teacher') return
    let cancelled = false
    void yearWelcomeService.get().then((row) => {
      if (!cancelled) setWelcome(row)
    }).catch(() => {})
    return () => {
      cancelled = true
    }
  }, [audience, user?.id])

  if (!welcome || (audience !== 'admin' && audience !== 'teacher')) return null
  return (
    <PromotionCelebration
      open
      audience={audience}
      onClose={() => {
        setWelcome(null)
        void yearWelcomeService.acknowledge()
      }}
    />
  )
}
