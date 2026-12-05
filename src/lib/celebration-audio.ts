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

function clap(ctx: AudioContext, destination: AudioNode, time: number) {
  const length = Math.floor(ctx.sampleRate * 0.06)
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
  gain.gain.setValueAtTime(0.18, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06)
  source.connect(filter)
  filter.connect(gain)
  gain.connect(destination)
  source.start(time)
  source.stop(time + 0.07)
}

/**
 * A loud, long tongue ululation: fast li-li-li on a high voice.
 * Several of these together fill the room.
 */
function ululate(
  ctx: AudioContext,
  destination: AudioNode,
  start: number,
  duration: number,
  baseFreq: number,
  rateHz: number,
  peak: number,
) {
  const osc = ctx.createOscillator()
  const bright = ctx.createOscillator()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()
  osc.type = 'sawtooth'
  bright.type = 'triangle'
  filter.type = 'bandpass'
  filter.Q.value = 5
  filter.frequency.setValueAtTime(baseFreq * 2, start)
  osc.connect(filter)
  bright.connect(filter)
  filter.connect(gain)
  gain.connect(destination)

  const step = 1 / rateHz
  const steps = Math.floor(duration / step)
  for (let i = 0; i < steps; i += 1) {
    const time = start + i * step
    const high = i % 2 === 0
    const freq = high ? baseFreq * 1.55 : baseFreq
    osc.frequency.setValueAtTime(freq, time)
    bright.frequency.setValueAtTime(freq * 2, time)
    filter.frequency.setValueAtTime(high ? freq * 1.8 : freq * 1.2, time)
    gain.gain.setValueAtTime(peak * 0.22, time)
    gain.gain.linearRampToValueAtTime(peak, time + step * 0.28)
    gain.gain.linearRampToValueAtTime(peak * 0.28, time + step - 0.004)
  }

  osc.start(start)
  bright.start(start)
  osc.stop(start + duration + 0.05)
  bright.stop(start + duration + 0.05)
  return () => {
    try {
      osc.stop()
      bright.stop()
    } catch {
      /* already stopped */
    }
  }
}

/** A huge ululation, with a few claps underneath. */
export function playCelebration(): { started: boolean; stop: () => void } {
  const ctx = audioContext()
  if (!ctx || ctx.state !== 'running') return { started: false, stop: () => {} }

  const master = ctx.createGain()
  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value = -10
  compressor.knee.value = 8
  compressor.ratio.value = 6
  compressor.attack.value = 0.003
  compressor.release.value = 0.2
  master.gain.setValueAtTime(0.95, ctx.currentTime)
  master.connect(compressor)
  compressor.connect(ctx.destination)

  const now = ctx.currentTime + 0.02
  const stops = [
    ululate(ctx, master, now, 8, 780, 14, 0.62),
    ululate(ctx, master, now + 0.35, 7.4, 1040, 15, 0.48),
    ululate(ctx, master, now + 0.7, 7, 620, 12, 0.42),
    ululate(ctx, master, now + 2.2, 5.5, 1280, 16, 0.4),
  ]
  ;[0.05, 0.22, 0.4, 3.1, 3.28].forEach((offset) => clap(ctx, master, now + offset))

  return {
    started: true,
    stop: () => stops.forEach((stop) => stop()),
  }
}
