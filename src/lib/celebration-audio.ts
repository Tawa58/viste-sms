const CLIP = '/sounds/applause.mp3'

let clip: HTMLAudioElement | null = null

function recording(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null
  if (!clip) {
    clip = new Audio(CLIP)
    clip.preload = 'auto'
  }
  return clip
}

/** Call inside the click that starts the celebration so the browser allows the voice. */
export function primeCelebrationAudio() {
  const audio = recording()
  if (!audio) return
  audio.volume = 1
  audio.load()
}

/** Recorded concert-hall applause. */
export function playCelebration(): { started: boolean; stop: () => void } {
  const audio = recording()
  if (!audio) return { started: false, stop: () => {} }
  audio.muted = false
  audio.volume = 1
  if (audio.paused || audio.ended) {
    audio.currentTime = 0
    void audio.play().catch(() => {})
  }
  return {
    started: true,
    stop: () => {
      audio.pause()
      audio.currentTime = 0
    },
  }
}

export function celebrationIsPlaying() {
  const audio = recording()
  return Boolean(audio && !audio.paused && !audio.ended && audio.currentTime > 0)
}
