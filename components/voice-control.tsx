"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Mic, MicOff, Volume2, VolumeX, AlertCircle } from "lucide-react"

interface VoiceControlProps {
  onStartGame: () => void
  onStopGame: () => void
  onNextRound: () => void
  onTogglePlayPause: () => void
  gameStarted: boolean
  isTimerActive: boolean
  videoId: string
}

export function VoiceControl({
  onStartGame,
  onStopGame,
  onNextRound,
  onTogglePlayPause,
  gameStarted,
  isTimerActive,
  videoId,
}: VoiceControlProps) {
  const [isListening, setIsListening] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(false)
  const [speechEnabled, setSpeechEnabled] = useState(true)
  const [lastCommand, setLastCommand] = useState("")
  const [isSupported, setIsSupported] = useState(false)
  const [error, setError] = useState("")

  const recognitionRef = useRef<any>(null)
  const restartTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Check browser support
  useEffect(() => {
    const supported = "webkitSpeechRecognition" in window || "SpeechRecognition" in window
    setIsSupported(supported)

    if (!supported) {
      setError("Speech recognition not supported. Please use Chrome, Edge, or Safari.")
    }
  }, [])

  // Initialize Speech Recognition
  useEffect(() => {
    if (!isSupported) return

    try {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      recognitionRef.current = new SpeechRecognition()

      // Simple configuration
      recognitionRef.current.continuous = false
      recognitionRef.current.interimResults = false
      recognitionRef.current.lang = "en-US"

      recognitionRef.current.onstart = () => {
        console.log("🎤 Voice recognition started")
        setIsListening(true)
        setError("")
      }

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript.toLowerCase().trim()
        console.log("🗣️ Command heard:", transcript)

        setLastCommand(transcript)
        processCommand(transcript)
      }

      recognitionRef.current.onerror = (event: any) => {
        console.log("❌ Speech error:", event.error)
        setIsListening(false)

        switch (event.error) {
          case "not-allowed":
            setError("Microphone access denied. Please allow microphone access.")
            break
          case "no-speech":
            setError("No speech detected. Try speaking louder.")
            break
          case "network":
            setError("Network error. Check your internet connection.")
            break
          default:
            setError("Speech recognition error. Try again.")
        }
      }

      recognitionRef.current.onend = () => {
        console.log("🔇 Voice recognition ended")
        setIsListening(false)

        // Auto-restart if enabled
        if (voiceEnabled && !error) {
          restartTimeoutRef.current = setTimeout(() => {
            startListening()
          }, 1000)
        }
      }
    } catch (err) {
      console.error("Failed to initialize speech recognition:", err)
      setError("Failed to initialize voice recognition.")
    }

    return () => {
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current)
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
    }
  }, [isSupported, voiceEnabled, error])

  // Start listening function
  const startListening = () => {
    if (!recognitionRef.current || isListening) return

    try {
      recognitionRef.current.start()
    } catch (err) {
      console.error("Failed to start listening:", err)
      setError("Failed to start listening. Try again.")
    }
  }

  // Process voice commands
  const processCommand = (command: string) => {
    console.log("🔄 Processing:", command)

    // Simple command matching
    if (command.includes("start")) {
      if (!videoId) {
        speak("Please load a YouTube video first")
        return
      }
      if (gameStarted) {
        speak("Game is already running")
        return
      }
      onStartGame()
      speak("Starting game!")
    } else if (command.includes("stop")) {
      if (!gameStarted) {
        speak("No game running")
        return
      }
      onStopGame()
      speak("Game stopped")
    } else if (command.includes("next")) {
      if (!gameStarted) {
        speak("No game running")
        return
      }
      if (isTimerActive) {
        speak("Wait for round to finish")
        return
      }
      onNextRound()
      speak("Next round!")
    } else if (command.includes("pause")) {
      onTogglePlayPause()
      speak("Paused")
    } else if (command.includes("play") && !command.includes("game")) {
      onTogglePlayPause()
      speak("Playing")
    } else if (command.includes("help")) {
      speak("Say: start, stop, next, pause, or play")
    } else {
      speak("Command not understood. Say help for commands.")
    }
  }

  // Text-to-speech
  const speak = (text: string) => {
    if (!speechEnabled) return

    try {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.rate = 1
      utterance.volume = 0.8
      window.speechSynthesis.speak(utterance)
    } catch (err) {
      console.error("Speech synthesis error:", err)
    }
  }

  // Toggle voice control
  const toggleVoiceControl = () => {
    if (!isSupported) {
      speak("Voice control not supported in this browser")
      return
    }

    if (voiceEnabled) {
      // Turn off
      setVoiceEnabled(false)
      setIsListening(false)
      setError("")
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current)
      }
      speak("Voice control off")
    } else {
      // Turn on
      setVoiceEnabled(true)
      setError("")
      startListening()
    }
  }

  return (
    <Card className="bg-white/10 backdrop-blur-md border-white/20">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Mic className="text-green-400" />
          Voice Control
          {voiceEnabled && (
            <Badge
              variant="secondary"
              className={isListening ? "bg-green-500/20 text-green-300" : "bg-yellow-500/20 text-yellow-300"}
            >
              {isListening ? "LISTENING" : "READY"}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Support Check */}
        {!isSupported && (
          <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-3">
            <div className="flex items-center gap-2 text-red-300">
              <AlertCircle className="w-4 h-4" />
              <span className="font-semibold">Not Supported</span>
            </div>
            <p className="text-red-200 text-sm mt-1">Please use Chrome, Edge, or Safari for voice control.</p>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="bg-orange-500/20 border border-orange-500/30 rounded-lg p-3">
            <div className="flex items-center gap-2 text-orange-300">
              <AlertCircle className="w-4 h-4" />
              <span className="font-semibold">Error</span>
            </div>
            <p className="text-orange-200 text-sm mt-1">{error}</p>
          </div>
        )}

        {/* Main Controls */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-white font-medium">Voice Recognition</span>
            <Button
              onClick={toggleVoiceControl}
              disabled={!isSupported}
              variant={voiceEnabled ? "default" : "outline"}
              className={
                voiceEnabled
                  ? "bg-green-600 hover:bg-green-700 text-white"
                  : "border-white/30 text-white hover:bg-white/20 bg-transparent"
              }
            >
              {voiceEnabled ? (
                <>
                  <Mic className={`w-4 h-4 mr-2 ${isListening ? "animate-pulse" : ""}`} />
                  ON
                </>
              ) : (
                <>
                  <MicOff className="w-4 h-4 mr-2" />
                  OFF
                </>
              )}
            </Button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-white font-medium">Voice Responses</span>
            <Button
              onClick={() => {
                setSpeechEnabled(!speechEnabled)
                if (!speechEnabled) speak("Voice responses on")
              }}
              variant={speechEnabled ? "default" : "outline"}
              className={
                speechEnabled
                  ? "bg-blue-600 hover:bg-blue-700 text-white"
                  : "border-white/30 text-white hover:bg-white/20 bg-transparent"
              }
            >
              {speechEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 mr-2" />
                  ON
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 mr-2" />
                  OFF
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Status */}
        {voiceEnabled && (
          <div className="bg-white/5 p-3 rounded-lg border border-white/10">
            <div className="text-white font-semibold mb-2">Status</div>
            <div className="text-sm text-gray-300">
              {isListening ? "🎤 Listening for commands..." : "⏸️ Ready to listen"}
            </div>
            {lastCommand && (
              <div className="mt-2 text-xs">
                <span className="text-gray-400">Last heard:</span>
                <div className="text-green-300 font-mono">"{lastCommand}"</div>
              </div>
            )}
          </div>
        )}

        {/* Simple Commands */}
        <div className="bg-white/5 p-3 rounded-lg border border-white/10">
          <h4 className="text-white font-semibold mb-2">Simple Commands</h4>
          <div className="grid grid-cols-2 gap-2 text-sm text-gray-300">
            <div>• "Start"</div>
            <div>• "Stop"</div>
            <div>• "Next"</div>
            <div>• "Pause"</div>
            <div>• "Play"</div>
            <div>• "Help"</div>
          </div>
        </div>

        {/* Manual Test */}
        {voiceEnabled && (
          <div className="flex gap-2">
            <Button
              onClick={startListening}
              disabled={isListening}
              size="sm"
              variant="outline"
              className="border-green-400/30 text-green-300 hover:bg-green-400/20 bg-transparent flex-1"
            >
              {isListening ? "Listening..." : "Listen Now"}
            </Button>
            <Button
              onClick={() => speak("Voice test successful!")}
              size="sm"
              variant="outline"
              className="border-blue-400/30 text-blue-300 hover:bg-blue-400/20 bg-transparent flex-1"
            >
              Test Speech
            </Button>
          </div>
        )}

        {!voiceEnabled && isSupported && (
          <div className="text-center text-gray-400 py-4">
            <Mic className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Click "ON" to enable voice control</p>
            <p className="text-xs mt-1">Then say simple commands like "start" or "stop"</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
