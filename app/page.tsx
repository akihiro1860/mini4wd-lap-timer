'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { useCamera } from '@/hooks/useCamera'
import { useMotionDetect } from '@/hooks/useMotionDetect'
import { CameraView } from '@/components/CameraView'
import { LapTimerControls } from '@/components/LapTimerControls'
import { LapList } from '@/components/LapList'

const STORAGE_KEY = 'mini4wd_laps'

export default function Home() {
  const { videoRef, isActive, error, startCamera, stopCamera } = useCamera()
  const [isRunning, setIsRunning] = useState(false)
  const [laps, setLaps] = useState<number[]>([])
  const [elapsedTime, setElapsedTime] = useState(0)
  const [detectionLineY, setDetectionLineY] = useState(0.5)

  const sessionStartRef = useRef<number | null>(null)
  const lastLapTimeRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) setLaps(JSON.parse(saved))
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(laps))
    } catch {
      // ignore
    }
  }, [laps])

  useEffect(() => {
    if (isRunning) {
      const tick = () => {
        if (sessionStartRef.current !== null) {
          setElapsedTime(Date.now() - sessionStartRef.current)
        }
        rafRef.current = requestAnimationFrame(tick)
      }
      rafRef.current = requestAnimationFrame(tick)
    } else {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current)
      }
    }
  }, [isRunning])

  const handleLapDetected = useCallback(() => {
    const now = Date.now()
    if (lastLapTimeRef.current !== null) {
      const lapTime = now - lastLapTimeRef.current
      setLaps(prev => [...prev, lapTime])
    }
    lastLapTimeRef.current = now
  }, [])

  useMotionDetect({
    videoRef,
    detectionLineY,
    isRunning,
    onLapDetected: handleLapDetected,
  })

  const handleStart = useCallback(() => {
    const now = Date.now()
    sessionStartRef.current = now
    lastLapTimeRef.current = now
    setIsRunning(true)
    setElapsedTime(0)
  }, [])

  const handleStop = useCallback(() => {
    setIsRunning(false)
  }, [])

  const handleReset = useCallback(() => {
    setIsRunning(false)
    setLaps([])
    setElapsedTime(0)
    sessionStartRef.current = null
    lastLapTimeRef.current = null
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
  }, [])

  const handleCameraToggle = useCallback(() => {
    if (isActive) {
      stopCamera()
      setIsRunning(false)
    } else {
      startCamera()
    }
  }, [isActive, startCamera, stopCamera])

  return (
    <main className="flex flex-col h-screen bg-gray-900 overflow-hidden">
      <div className="flex-1 relative min-h-0">
        <CameraView
          videoRef={videoRef}
          detectionLineY={detectionLineY}
          onDetectionLineChange={setDetectionLineY}
          isActive={isActive}
        />
      </div>

      <div className="bg-gray-900 border-t border-gray-800 flex-shrink-0">
        {error && (
          <p className="text-red-400 text-xs text-center px-4 pt-2">{error}</p>
        )}
        <p className="text-xs text-center text-gray-600 pt-2">
          黄線をドラッグして検出位置を調整
        </p>
        <LapTimerControls
          isRunning={isRunning}
          isCameraActive={isActive}
          onStart={handleStart}
          onStop={handleStop}
          onReset={handleReset}
          onCameraToggle={handleCameraToggle}
          elapsedTime={elapsedTime}
        />
        <LapList laps={laps} />
      </div>
    </main>
  )
}
