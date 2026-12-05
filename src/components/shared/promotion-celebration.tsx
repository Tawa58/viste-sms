import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useStudentPortal } from '@/contexts/student-portal-context'
import { celebrationIsPlaying, playCelebration, primeCelebrationAudio } from '@/lib/celebration-audio'
import { studentPortalService } from '@/services/student-portal'

const EMOJIS = ['👏', '🎉', '🎊', '🙌', '✨', '👏']

export function PromotionCelebration({
  open,
  className,
  onClose,
}: {
  open: boolean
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
        <h2 className="mt-3 font-display text-3xl font-semibold">Welcome to a new year</h2>
        <p className="mt-3 text-base text-muted-foreground">
          Perform your best in your new class{className ? `, ${className}` : ''}.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">Your student number stays the same.</p>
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
