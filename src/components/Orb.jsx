// Orb.jsx — Canvas-based fluid orb inspired by ChatGPT's voice mode.
// Uses quadratic Bezier curves, blend modes, and gradient layers
// for an organic, aurora-like animation driven by the status prop.

import { useRef, useEffect } from 'react'

export default function Orb({ status = 'idle' }) {
  const canvasRef = useRef(null)
  const animationRef = useRef(null)
  const statusRef = useRef(status)

  // Keep statusRef in sync so the animation loop always reads current status
  useEffect(() => {
    statusRef.current = status
  }, [status])

  // Single animation loop — runs once on mount, reads statusRef for reactivity
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    const dpr = window.devicePixelRatio || 1
    const pi = Math.PI
    const numPoints = 12
    const baseOrbRadius = 135
    const w = 400
    const h = 400
    const center = { x: w / 2, y: h / 2 }

    // Canvas setup with DPR scaling
    canvas.width = w * dpr
    canvas.height = h * dpr
    canvas.style.width = w + 'px'
    canvas.style.height = h + 'px'
    ctx.scale(dpr, dpr)

    // Animation state
    let tick = 0
    let voiceIntensity = 0
    let orbSizeMultiplier = 0.9

    // Initialize three swing-circle layers
    const circles = []
    for (let idx = 0; idx < 3; idx++) {
      const swingpoints = []
      for (let i = 0; i < numPoints; i++) {
        const radian = (pi * 2 / numPoints) * i
        swingpoints.push({
          x: center.x + baseOrbRadius * 0.9 * Math.cos(radian),
          y: center.y + baseOrbRadius * 0.9 * Math.sin(radian),
          radian,
          range: Math.floor(Math.random() * 11) + 5,
          phase: Math.random() * pi * 2,
        })
      }
      circles.push(swingpoints)
    }

    function random(min, max) {
      return Math.floor(Math.random() * (max - min + 1)) + min
    }

    function createGradient(angle, colorStops, x, y, radius) {
      const angleRad = ((angle - 90) * pi) / 180
      const gradient = ctx.createLinearGradient(
        x - Math.cos(angleRad) * radius,
        y - Math.sin(angleRad) * radius,
        x + Math.cos(angleRad) * radius,
        y + Math.sin(angleRad) * radius
      )
      colorStops.forEach(stop => {
        gradient.addColorStop(stop.position / 100, stop.color)
      })
      return gradient
    }

    function drawCurve(pts, fillStyle) {
      ctx.fillStyle = fillStyle
      ctx.beginPath()
      ctx.moveTo(
        (pts[pts.length - 1].x + pts[0].x) / 2,
        (pts[pts.length - 1].y + pts[0].y) / 2
      )
      for (let i = 0; i < pts.length; i++) {
        const next = (i + 1) % pts.length
        ctx.quadraticCurveTo(
          pts[i].x, pts[i].y,
          (pts[i].x + pts[next].x) / 2,
          (pts[i].y + pts[next].y) / 2
        )
      }
      ctx.closePath()
      ctx.fill()
    }

    function drawOrb(currentOrbRadius) {
      ctx.filter = `blur(${12 + voiceIntensity * 8}px)`
      const gradient = createGradient(98, [
        { position: 3.79, color: '#E7FDFD' },
        { position: 51.25, color: '#F2EDFC' },
        { position: 98.71, color: '#FDE7E3' },
      ], center.x, center.y, currentOrbRadius)
      ctx.globalAlpha = 0.9 + voiceIntensity * 0.1
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.arc(center.x, center.y, currentOrbRadius, 0, pi * 2)
      ctx.fill()
      ctx.filter = 'none'
      ctx.globalAlpha = 1
    }

    function animate() {
      const currentStatus = statusRef.current
      ctx.clearRect(0, 0, w, h)

      // Simulate voice intensity per status (organic sine-wave variation)
      let targetIntensity = 0
      if (currentStatus === 'speaking') {
        targetIntensity = 0.4 + Math.sin(tick * 0.1) * 0.25 + Math.sin(tick * 0.17) * 0.15
      }

      // Smooth transitions
      voiceIntensity += (targetIntensity - voiceIntensity) * 0.1

      const sizeTarget = currentStatus === 'speaking' ? 1.0 : 0.9
      orbSizeMultiplier += (sizeTarget - orbSizeMultiplier) * 0.08

      // Orb radius with idle breathing + voice pulse
      const idlePulse = Math.sin(tick * 0.02) * 0.015
      const voicePulse = voiceIntensity * 0.35
      const currentOrbRadius = baseOrbRadius * orbSizeMultiplier * (1 + idlePulse + voicePulse)

      // Draw three swing-circle layers with blend modes
      circles.forEach((swingpoints, k) => {
        swingpoints.forEach((point) => {
          point.phase += random(1, 10) * -0.005 * (1 + voiceIntensity * 4)
          const phase = 2 * Math.sin(tick / 85)
          const displacement = point.range * phase * Math.sin(point.phase) * (0.5 + voiceIntensity * 2.5)
          const r = Math.max(
            currentOrbRadius * 0.85,
            Math.min(currentOrbRadius + 3 + displacement * 0.8, currentOrbRadius * 1.4)
          )
          point.radian += (pi / 720) * (0.5 + voiceIntensity * 3)
          point.x = center.x + r * Math.cos(point.radian)
          point.y = center.y + r * Math.sin(point.radian)
        })

        if (k === 0) ctx.globalCompositeOperation = 'multiply'
        else if (k === 1) ctx.globalCompositeOperation = 'screen'
        else ctx.globalCompositeOperation = 'overlay'

        ctx.filter = `blur(${1.5 + voiceIntensity * 1.5}px)`

        const opacity = 0.08 + voiceIntensity * 0.35
        const gradientRadius = Math.min(
          currentOrbRadius * (1.3 + voiceIntensity * 0.6),
          Math.min(w, h) * 0.38
        )

        const gradient = createGradient(98, [
          { position: 3.79, color: `rgba(20, 186, 203, ${opacity})` },
          { position: 27.52, color: `rgba(81, 136, 241, ${opacity * 1.5})` },
          { position: 51.25, color: `rgba(176, 102, 205, ${opacity * 2})` },
          { position: 74.98, color: `rgba(241, 126, 153, ${opacity * 1.5})` },
          { position: 98.71, color: `rgba(245, 149, 147, ${opacity})` },
        ], center.x, center.y, gradientRadius)

        drawCurve(swingpoints, gradient)
      })

      // Reset compositing for main orb
      ctx.filter = 'none'
      ctx.globalCompositeOperation = 'source-over'
      drawOrb(currentOrbRadius)

      tick++
      animationRef.current = requestAnimationFrame(animate)
    }

    animate()

    return () => {
      cancelAnimationFrame(animationRef.current)
    }
  }, [])

  return (
    <div className="flex items-center justify-center">
      <canvas ref={canvasRef} />
    </div>
  )
}
