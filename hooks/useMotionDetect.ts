'use client'
import { useRef, useCallback, useEffect } from 'react'

interface UseMotionDetectOptions {
  videoRef: React.RefObject<HTMLVideoElement | null>
  detectionLineY: number
  /**
   * 1ピクセルが「大きく変化した」とみなすRGB差の下限。
   * 振動による弱い変化（薄く広いノイズ）はこの値を超えにくく、
   * マシン通過による強い変化（濃い変化）だけがカウント対象になる。
   */
  pixelDiffThreshold?: number
  /**
   * 検出線のうち「大きく変化したピクセル」が占める割合の下限（0〜1）。
   * マシンは線の一定幅を占めるため割合が高くなり、
   * 振動は変化が薄いため割合が低いまま、という違いで両者を切り分ける。
   */
  coverageThreshold?: number
  /**
   * 連続して条件を満たす必要があるフレーム数。
   * 振動による一瞬のスパイクを弾き、継続的な通過だけを拾う。
   */
  minConsecutiveFrames?: number
  debounceMs?: number
  onLapDetected: () => void
  isRunning: boolean
}

export function useMotionDetect({
  videoRef,
  detectionLineY,
  pixelDiffThreshold = 50,
  coverageThreshold = 0.1,
  minConsecutiveFrames = 2,
  debounceMs = 500,
  onLapDetected,
  isRunning,
}: UseMotionDetectOptions) {
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const prevDataRef = useRef<Uint8ClampedArray | null>(null)
  const lastDetectionRef = useRef<number>(0)
  const consecutiveRef = useRef<number>(0)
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
      // 「平均変化量」ではなく「強く変化したピクセルの割合（カバレッジ）」で判定する。
      // 振動は線全体に薄い変化を広げるだけで個々の変化は小さく、カバレッジが上がらない。
      // マシン通過は線の一部を濃く塗り替えるためカバレッジが跳ね上がる。
      let changedPixels = 0
      for (let i = 0; i < lineData.data.length; i += 4) {
        const dr = Math.abs(lineData.data[i] - prevDataRef.current[i])
        const dg = Math.abs(lineData.data[i + 1] - prevDataRef.current[i + 1])
        const db = Math.abs(lineData.data[i + 2] - prevDataRef.current[i + 2])
        if ((dr + dg + db) / 3 > pixelDiffThreshold) {
          changedPixels++
        }
      }
      const coverage = changedPixels / canvas.width

      if (coverage > coverageThreshold) {
        consecutiveRef.current++
      } else {
        consecutiveRef.current = 0
      }

      // 一定割合の変化が連続フレームで続いたときだけ通過とみなす。
      if (consecutiveRef.current >= minConsecutiveFrames) {
        const now = Date.now()
        if (now - lastDetectionRef.current > debounceMs) {
          lastDetectionRef.current = now
          consecutiveRef.current = 0
          onLapDetectedRef.current()
        }
      }
    }

    prevDataRef.current = lineData.data.slice()
    rafRef.current = requestAnimationFrame(analyzeFrame)
  }, [videoRef, detectionLineY, pixelDiffThreshold, coverageThreshold, minConsecutiveFrames, debounceMs])

  useEffect(() => {
    if (isRunning) {
      prevDataRef.current = null
      lastDetectionRef.current = 0
      consecutiveRef.current = 0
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
