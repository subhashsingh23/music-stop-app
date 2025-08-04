interface TimerDisplayProps {
  timeLeft: number
  isActive: boolean
  currentRound?: number
  roundSettings?: Array<{ round: number; minTime: number; maxTime: number; color: string }>
}

export function TimerDisplay({ timeLeft, isActive, currentRound = 1, roundSettings = [] }: TimerDisplayProps) {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  const getCurrentRoundSettings = () => {
    const roundIndex = Math.min(currentRound - 1, roundSettings.length - 1)
    return roundSettings[roundIndex] || { minTime: 10, maxTime: 30, color: "blue" }
  }

  const currentSettings = getCurrentRoundSettings()
  const maxTime = currentSettings.maxTime

  // Define color classes to ensure they're included in the build
  const getColorClasses = (color: string) => {
    const colorMap: Record<string, { text: string; bg: string; border: string }> = {
      green: { text: "text-green-400", bg: "bg-green-400", border: "border-green-400" },
      blue: { text: "text-blue-400", bg: "bg-blue-400", border: "border-blue-400" },
      purple: { text: "text-purple-400", bg: "bg-purple-400", border: "border-purple-400" },
      orange: { text: "text-orange-400", bg: "bg-orange-400", border: "border-orange-400" },
      red: { text: "text-red-400", bg: "bg-red-400", border: "border-red-400" },
      pink: { text: "text-pink-400", bg: "bg-pink-400", border: "border-pink-400" },
      cyan: { text: "text-cyan-400", bg: "bg-cyan-400", border: "border-cyan-400" },
      yellow: { text: "text-yellow-400", bg: "bg-yellow-400", border: "border-yellow-400" },
      indigo: { text: "text-indigo-400", bg: "bg-indigo-400", border: "border-indigo-400" },
    }
    return colorMap[color] || colorMap.blue
  }

  const colorClasses = getColorClasses(currentSettings.color)

  return (
    <div className="text-center">
      <div className="text-6xl font-bold text-white mb-2 font-mono">
        {isActive ? (
          <span className={timeLeft <= 5 ? "text-red-400 animate-pulse" : colorClasses.text}>
            {formatTime(timeLeft)}
          </span>
        ) : (
          <span className="text-gray-400">--:--</span>
        )}
      </div>
      <div className="text-sm text-gray-300">
        {isActive ? "Time Remaining" : "Timer Ready"}
        {/* Always show round settings when we have them, regardless of timer state */}
        {roundSettings.length > 0 && currentRound > 0 && (
          <div className="mt-1">
            <span className={`${colorClasses.text} font-semibold`}>
              Round {currentRound}: {currentSettings.minTime}-{currentSettings.maxTime}s range
            </span>
          </div>
        )}
      </div>

      {/* Progress bar */}
      {isActive && (
        <div className="w-full bg-white/20 rounded-full h-2 mt-4">
          <div
            className={`h-2 rounded-full transition-all duration-1000 ${
              timeLeft <= 5 ? "bg-red-400" : colorClasses.bg
            }`}
            style={{ width: `${(timeLeft / maxTime) * 100}%` }}
          />
        </div>
      )}

      {/* Round difficulty indicator */}
      {roundSettings.length > 0 && (
        <div className="mt-3 flex justify-center">
          <div
            className={`px-3 py-1 rounded-full text-xs font-semibold ${colorClasses.bg}/20 ${colorClasses.text} ${colorClasses.border}/30 border`}
          >
            {currentRound <= 2 ? "🟢 Easy" : currentRound <= 4 ? "🟡 Medium" : "🔴 Hard"}
          </div>
        </div>
      )}
    </div>
  )
}
