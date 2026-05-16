'use client'

interface LapTimerControlsProps {
  isRunning: boolean
  isCameraActive: boolean
  onStart: () => void
  onStop: () => void
  onReset: () => void
  onCameraToggle: () => void
  elapsedTime: number
}

function formatTime(ms: number): string {
  const minutes = Math.floor(ms / 60000)
  const seconds = Math.floor((ms % 60000) / 1000)
  const millis = ms % 1000
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`
}

export function LapTimerControls({
  isRunning,
  isCameraActive,
  onStart,
  onStop,
  onReset,
  onCameraToggle,
  elapsedTime,
}: LapTimerControlsProps) {
  return (
    <div className="flex flex-col items-center gap-3 py-3 px-4">
      <div className="text-5xl font-mono font-bold text-white tabular-nums tracking-tight">
        {formatTime(elapsedTime)}
      </div>
      <div className="flex gap-2 w-full justify-center">
        <button
          onClick={onCameraToggle}
          className="flex-1 max-w-[90px] py-2.5 rounded-xl font-bold text-sm bg-gray-700 text-white active:bg-gray-600 transition-colors"
        >
          {isCameraActive ? 'CAM OFF' : 'CAM ON'}
        </button>
        {!isRunning ? (
          <button
            onClick={onStart}
            disabled={!isCameraActive}
            className="flex-1 max-w-[120px] py-2.5 rounded-xl font-bold text-sm bg-green-600 text-white disabled:opacity-40 active:bg-green-500 transition-colors"
          >
            スタート
          </button>
        ) : (
          <button
            onClick={onStop}
            className="flex-1 max-w-[120px] py-2.5 rounded-xl font-bold text-sm bg-red-600 text-white active:bg-red-500 transition-colors"
          >
            ストップ
          </button>
        )}
        <button
          onClick={onReset}
          className="flex-1 max-w-[90px] py-2.5 rounded-xl font-bold text-sm bg-amber-600 text-white active:bg-amber-500 transition-colors"
        >
          リセット
        </button>
      </div>
    </div>
  )
}
