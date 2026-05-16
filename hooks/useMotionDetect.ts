'use client'
import { useRef, useCallback, useEffect } from 'react'

interface UseMotionDetectOptions {
  videoRef: React.RefObject<HTMLVideoElement | null>
  detectionLineY: number
  threshold?: number
  debounceMs?: number
  onLapDetected: () => void
  isRunning: boolean
}

export function useMotionDetect({
  videoRef,
  detectionLineY,
  threshold = 30,
  debounceMs = 500,
  onLapDetected,
  isRunning,
}: UseMotionDetectOptions) {
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const prevDataRef = useRef<Uint8ClampedArray | null>(null)
  const lastDetectionRef = useRef<number>(0)
  const rafRef = useRef<number | null>(null)
  const onLapDetectedRef = useRef(onLapDetected)

  useEffect(() => {
    onLapDetectedRef.current = onLapDetected
  }, [onLapDetected])

  const analyzeFrame = useCallback(() => {
    const video = videoRef.current
    if (!video || video.readyState < 2 || video.videoWidth === 0) {
      rafRef.current = requestAnimationFrame(analyzeFrame)
      return
    }

    if (!offscreenCanvasRef.current) {
      offscreenCanvasRef.current = document.createElement('canvas')
    }
    const canvas = offscreenCanvasRef.current
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) {
      rafRef.current = requestAnimationFrame(analyzeFrame)
      return
    }

    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
    }

    ctx.drawImage(video, 0, 0)
    const lineY = Math.floor(detectionLineY * video.videoHeight)
    const lineData = ctx.getImageData(0, lineY, canvas.width, 1)

    if (prevDataRef.current && prevDataRef.current.length === lineData.data.length) {
      let totalDiff = 0
      for (let i = 0; i < lineData.data.length; i += 4) {
        const dr = Math.abs(lineData.data[i] - prevDataRef.current[i])
        const dg = Math.abs(lineData.data[i + 1] - prevDataRef.current[i + 1])
        const db = Math.abs(lineData.data[i + 2] - prevDataRef.current[i + 2])
        totalDiff += (dr + dg + db) / 3
      }
      const avgDiff = totalDiff / canvas.width

      if (avgDiff > threshold) {
        const now = Date.now()
        if (now - lastDetectionRef.current > debounceMs) {
          lastDetectionRef.current = now
          onLapDetectedRef.current()
        }
      }
    }

    prevDataRef.current = lineData.data.slice()
    rafRef.current = requestAnimationFrame(analyzeFrame)
  }, [videoRef, detectionLineY, threshold, debounceMs])

  useEffect(() => {
    if (isRunning) {
      prevDataRef.current = null
      lastDetectionRef.current = 0
      rafRef.current = requestAnimationFrame(analyzeFrame)
    } else {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [isRunning, analyzeFrame])
}
