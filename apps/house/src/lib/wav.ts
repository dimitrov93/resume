/** Enough for speech, and small: a minute is under 2 MB. */
export const VOICE_RATE = 16000

/** One channel of sound as a WAV file, made smaller by taking the average of the samples that fall together. */
export function toWav(sound: Float32Array, rate: number): ArrayBuffer {
  const step = Math.max(1, rate / VOICE_RATE)
  const length = Math.floor(sound.length / step)
  const view = new DataView(new ArrayBuffer(44 + length * 2))
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  const outRate = Math.round(rate / step)
  text(0, 'RIFF')
  view.setUint32(4, 36 + length * 2, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, outRate, true)
  view.setUint32(28, outRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, length * 2, true)
  for (let i = 0; i < length; i++) {
    const from = Math.floor(i * step)
    const to = Math.max(from + 1, Math.floor((i + 1) * step))
    let sum = 0
    for (let j = from; j < to; j++) sum += sound[j]
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sum / (to - from))) * 0x7fff, true)
  }
  return view.buffer as ArrayBuffer
}
