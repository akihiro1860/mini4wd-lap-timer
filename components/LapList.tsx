'use client'

interface LapListProps {
  laps: number[]
}

function formatLapTime(ms: number): string {
  const minutes = Math.floor(ms / 60000)
  const seconds = Math.floor((ms % 60000) / 1000)
  const millis = ms % 1000
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`
}

function formatDiff(ms: number): string {
  const sign = ms >= 0 ? '+' : '-'
  return sign + formatLapTime(Math.abs(ms))
}

export function LapList({ laps }: LapListProps) {
  if (laps.length === 0) {
    return (
      <div className="text-center text-gray-500 py-3 text-xs">
        ラップ記録なし
      </div>
    )
  }

  const bestLap = Math.min(...laps)

  return (
    <div className="overflow-y-auto max-h-44 px-4 pb-2">
      <table className="w-full text-sm border-collapse">
        <thead className="sticky top-0 bg-gray-900">
          <tr className="text-gray-500 text-xs">
            <th className="text-left py-1 pr-2 font-medium">LAP</th>
            <th className="text-right py-1 pr-2 font-medium">タイム</th>
            <th className="text-right py-1 font-medium">差分</th>
          </tr>
        </thead>
        <tbody>
          {[...laps].reverse().map((lap, reversedIdx) => {
            const i = laps.length - 1 - reversedIdx
            const isBest = lap === bestLap
            const diff = i > 0 ? lap - laps[i - 1] : null
            return (
              <tr
                key={i}
                className={`border-t border-gray-800 ${isBest ? 'text-yellow-400' : 'text-white'}`}
              >
                <td className="py-1 pr-2 font-mono text-sm">
                  {isBest ? '★' : ''} {i + 1}
                </td>
                <td className="py-1 pr-2 font-mono text-right text-sm">
                  {formatLapTime(lap)}
                </td>
                <td className={`py-1 font-mono text-right text-xs ${diff !== null && diff < 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {diff !== null ? formatDiff(diff) : '—'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
