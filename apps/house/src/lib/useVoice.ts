'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { toWav } from './wav'

export const MAX_SECONDS = 60
const BARS = 24
/** How often the bars and the clock are drawn. */
const TICK = 80
/** Shorter than this is a mistaken tap. */
const MIN_SECONDS = 0.6

type Session = { stream: MediaStream; context: AudioContext; chunks: Float32Array[]; count: number; peak: number; timer: ReturnType<typeof setInterval> }

const problemOf = (e: unknown) => {
  const name = e instanceof Error ? e.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Микрофонът е спрян за „Вкъщи“. Разреши го от настройките на телефона или напиши какво да купим.'
  if (name === 'NotFoundError') return 'Не намирам микрофон. Напиши какво да купим.'
  return 'Микрофонът не тръгна. Опитай пак или напиши какво да купим.'
}

/**
 * Records speech as a WAV file. The sound is taken straight from the microphone, because on iPhone neither
 * the browser's own speech recognition nor its recorder works every time in an app on the home screen.
 */
export function useVoice({ onDone, onProblem }: { onDone: (voice: File) => void; onProblem: (text: string) => void }) {
  const [state, setState] = useState<'off' | 'starting' | 'on'>('off')
  const [seconds, setSeconds] = useState(0)
  const [levels, setLevels] = useState<number[]>([])
  const session = useRef<Session | null>(null)
  /** Grows with every start and stop, so a permission given after "Откажи" does not start a recording. */
  const turn = useRef(0)
  const handlers = useRef({ onDone, onProblem })
  useEffect(() => {
    handlers.current = { onDone, onProblem }
  })

  const close = useCallback(() => {
    turn.current++
    const now = session.current
    session.current = null
    if (now) {
      clearInterval(now.timer)
      now.stream.getTracks().forEach((t) => t.stop())
      void now.context.close()
    }
    return now
  }, [])
  const cancel = useCallback(() => {
    close()
    setState('off')
  }, [close])
  const finish = useCallback(() => {
    const now = close()
    setState('off')
    if (!now) return
    const rate = now.context.sampleRate
    if (now.count < rate * MIN_SECONDS) return handlers.current.onProblem('Не чух нищо. Докосни микрофона, говори и после натисни „Готово“.')
    const sound = new Float32Array(now.count)
    let at = 0
    for (const chunk of now.chunks) {
      sound.set(chunk, at)
      at += chunk.length
    }
    handlers.current.onDone(new File([toWav(sound, rate)], 'voice.wav', { type: 'audio/wav' }))
  }, [close])

  const start = useCallback(async () => {
    close()
    const mine = turn.current
    setState('starting')
    setSeconds(0)
    setLevels(Array(BARS).fill(0))
    let context: AudioContext | undefined
    let stream: MediaStream | undefined
    const drop = () => {
      stream?.getTracks().forEach((t) => t.stop())
      if (context && context.state !== 'closed') void context.close()
    }
    try {
      // Made before the first wait: iPhone lets sound start only right after a tap.
      context = new AudioContext()
      void context.resume()
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      await context.audioWorklet.addModule('/voice.js')
      await context.resume()
      if (mine !== turn.current) return drop()
      const node = new AudioWorkletNode(context, 'voice', { numberOfOutputs: 0 })
      const now: Session = { stream, context, chunks: [], count: 0, peak: 0, timer: setInterval(() => {
        const past = now.count / now.context.sampleRate
        setSeconds(past)
        setLevels((old) => [...old.slice(1), Math.min(1, now.peak * 2.5)])
        now.peak = 0
        if (past >= MAX_SECONDS) finish()
      }, TICK) }
      node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
        now.chunks.push(data)
        now.count += data.length
        for (const v of data) now.peak = Math.max(now.peak, Math.abs(v))
      }
      context.createMediaStreamSource(stream).connect(node)
      // A phone call or another app can take the microphone away; keep what was said until then.
      stream.getAudioTracks()[0].onended = finish
      session.current = now
      setState('on')
    } catch (e) {
      drop()
      if (mine !== turn.current) return
      setState('off')
      handlers.current.onProblem(problemOf(e))
    }
  }, [close, finish])

  // The microphone must not stay on after the page is left.
  useEffect(() => () => void close(), [close])
  return { state, seconds, levels, start, finish, cancel }
}
