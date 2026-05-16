'use client'
import { useRef, useEffect, useCallback } from 'react'

interface CameraViewProps {
  videoRef: React.RefObject<HTMLVideoElement | null>
  detectionLineY: number
  onDetectionLineChange: (y: number) => void
  isActive: boolean
}

export function CameraView({
  videoRef,
  detectionLineY,
  onDetectionLineChange,
  isActive,
}: CameraViewProps) {
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef<number | null>(null)

  const drawOverlay = useCallback(() => {
    const canvas = overlayCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const w = canvas.offsetWidth
    const h = canvas.offsetHeight
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }

    ctx.clearRect(0, 0, w, h)

    const y = detectionLineY * h

    ctx.save()
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.9)'
    ctx.lineWidth = 3
    ctx.setLineDash([12, 6])
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
    ctx.restore()

    ctx.save()
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.fillRect(6, y - 22, 72, 20)
    ctx.fillStyle = '#FFD700'
    ctx.font = 'bold 12px sans-serif'
    ctx.fillText('検出ライン', 10, y - 7)
    ctx.restore()
  }, [detectionLineY])

  useEffect(() => {
    const loop = () => {
      drawOverlay()
      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [drawOverlay])

  const clampY = (e: React.PointerEvent<HTMLCanvasElement>): number => {
    const rect = e.currentTarget.getBoundingClientRect()
    return Math.max(0.05, Math.min(0.95, (e.clientY - rect.top) / rect.height))
  }

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      onDetectionLineChange(clampY(e))
    },
    [onDetectionLineChange]
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.buttons !== 1) return
      onDetectionLineChange(clampY(e))
    },
    [onDetectionLineChange]
  )

  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="w-full h-full object-cover"
      />
      {!isActive && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white gap-3">
          <svg
            className="w-16 h-16 text-gray-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M15 10l4.553-2.276A1 1 0 0121 8.723v6.554a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h10a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z"
            />
          </svg>
          <p className="text-gray-400 text-sm">カメラONボタンで開始</p>
        </div>
      )}
      <canvas
        ref={overlayCanvasRef}
        className="absolute inset-0 w-full h-full cursor-ns-resize touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
      />
    </div>
  )
}
