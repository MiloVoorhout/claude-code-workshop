import { useState, useEffect, useRef, useCallback } from 'react'

const BAR_COUNT = 50
const MIN_HEIGHT = 2
const MAX_HEIGHT = 48
const SAMPLE_INTERVAL = 60 // ms between samples
const NOISE_GATE = 0.02 // RMS below this → silence
const POWER_CURVE = 0.6 // expand dynamic range (quiet speech still visible)

export default function WaveformBars({ analyserRef, isActive }) {
  const [bars, setBars] = useState(() => new Array(BAR_COUNT).fill(MIN_HEIGHT))
  const rafRef = useRef(null)
  const lastSampleRef = useRef(0)
  const dataArrayRef = useRef(null)

  const sampleAudio = useCallback(() => {
    const analyser = analyserRef?.current
    if (!analyser) return null

    // Lazily allocate the buffer
    if (!dataArrayRef.current || dataArrayRef.current.length !== analyser.fftSize) {
      dataArrayRef.current = new Uint8Array(analyser.fftSize)
    }

    const dataArray = dataArrayRef.current
    analyser.getByteTimeDomainData(dataArray)

    // Compute RMS: samples are 0-255, centered at 128
    let sumSquares = 0
    for (let i = 0; i < dataArray.length; i++) {
      const normalized = (dataArray[i] - 128) / 128 // -1 to 1
      sumSquares += normalized * normalized
    }
    const rms = Math.sqrt(sumSquares / dataArray.length) // 0 to ~1

    // Noise gate: filter ambient mic hiss
    const gated = rms < NOISE_GATE ? 0 : rms

    // Power curve: expand dynamic range so quiet speech is visible
    const curved = gated > 0 ? Math.pow(gated, POWER_CURVE) : 0

    // Map to bar height range
    return MIN_HEIGHT + curved * (MAX_HEIGHT - MIN_HEIGHT)
  }, [analyserRef])

  useEffect(() => {
    if (!isActive) {
      // Stop the animation loop but DON'T reset bars — they freeze in place
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      return
    }

    const tick = (timestamp) => {
      if (timestamp - lastSampleRef.current >= SAMPLE_INTERVAL) {
        lastSampleRef.current = timestamp
        const height = sampleAudio()
        // Only push a new bar if we got a valid sample
        if (height !== null) {
          setBars((prev) => [...prev.slice(1), height])
        }
      }
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [isActive, sampleAudio])

  return (
    <div className="flex items-center gap-[2px] h-14 px-3 rounded-full bg-gray-50 overflow-hidden">
      {bars.map((height, i) => (
        <div
          key={i}
          className="w-[3px] min-w-[3px] rounded-full bg-gray-300"
          style={{
            height: `${Math.round(height)}px`,
            transition: 'height 80ms ease-out',
          }}
        />
      ))}
    </div>
  )
}
