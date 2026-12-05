type AudioContextCtor = typeof AudioContext

function audioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = (window.AudioContext ||
    (window as Window & { webkitAudioContext?: AudioContextCtor }).webkitAudioContext) as
    | AudioContextCtor
    | undefined
  if (!Ctor) return null
  const existing = (audioContext as { current?: AudioContext }).current
  if (existing) return existing
  const created = new Ctor()
  ;(audioContext as { current?: AudioContext }).current = created
  return created
}

/** Call inside the click that starts the celebration so the browser allows sound. */
export function primeCelebrationAudio() {
  const ctx = audioContext()
  if (!ctx) return
  void ctx.resume()
}

function clap(ctx: AudioContext, time: number) {
  const length = Math.floor(ctx.sampleRate * 0.07)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2
  }
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.value = 900
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.45, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.07)
  source.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)
  source.start(time)
  source.stop(time + 0.08)
}

function ululate(ctx: AudioContext, start: number, duration = 3) {
  const osc = ctx.createOscillator()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  filter.type = 'bandpass'
  filter.frequency.value = 1200
  filter.Q.value = 3
  osc.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)
  const step = 0.09
  const steps = Math.floor(duration / step)
  for (let i = 0; i < steps; i += 1) {
    const time = start + i * step
    osc.frequency.setValueAtTime(i % 2 === 0 ? 920 : 640, time)
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(0.07, time + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + step - 0.01)
  }
  osc.start(start)
  osc.stop(start + duration + 0.05)
  return () => {
    try {
      osc.stop()
    } catch {
      /* already stopped */
    }
  }
}

/** Clapping and a short ululation. Returns false when the browser is still blocking sound. */
export function playCelebration(): { started: boolean; stop: () => void } {
  const ctx = audioContext()
  if (!ctx || ctx.state !== 'running') return { started: false, stop: () => {} }
  const now = ctx.currentTime + 0.02
  ;[0, 0.16, 0.3, 0.62, 0.78, 1.2, 1.36, 1.9, 2.08, 2.5].forEach((offset) => {
    clap(ctx, now + offset)
  })
  const stopUlulation = ululate(ctx, now + 0.15)
  return { started: true, stop: stopUlulation }
}
