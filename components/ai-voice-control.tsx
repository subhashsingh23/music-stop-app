"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { MicOff, Volume2, VolumeX, AlertCircle, Brain, Sparkles } from "lucide-react"

interface Song {
  id: string
  title: string
  url: string
  duration?: string
}

interface AIVoiceControlProps {
  onStartGame: () => void
  onStopGame: () => void
  onNextRound: () => void
  onTogglePlayPause: () => void
  gameStarted: boolean
  isTimerActive: boolean
  videoId: string
  currentRound: number
  playersRemaining: number
  onLoadVideo: (url: string) => void
  youtubeUrl: string
  // Playlist props
  playlist: Song[]
  currentSong: Song | null
  onAddSong: (song: Song) => void
  onNextSong: () => void
  onShufflePlaylist: () => void
  onClearPlaylist: () => void
}

export function AIVoiceControl({
  onStartGame,
  onStopGame,
  onNextRound,
  onTogglePlayPause,
  gameStarted,
  isTimerActive,
  videoId,
  currentRound,
  playersRemaining,
  onLoadVideo,
  youtubeUrl,
  playlist,
  currentSong,
  onAddSong,
  onNextSong,
  onShufflePlaylist,
  onClearPlaylist,
}: AIVoiceControlProps) {
  const [isListening, setIsListening] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(false)
  const [speechEnabled, setSpeechEnabled] = useState(true)
  const [lastCommand, setLastCommand] = useState("")
  const [aiResponse, setAiResponse] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [isSupported, setIsSupported] = useState(false)
  const [error, setError] = useState("")
  const [conversationHistory, setConversationHistory] = useState<Array<{ user: string; ai: string; timestamp: Date }>>(
    [],
  )
  const [isLoadingVideo, setIsLoadingVideo] = useState(false)
  const [suggestedVideos] = useState([
    { title: "Happy Upbeat Music", url: "https://www.youtube.com/watch?v=ZbZSe6N_BXs", id: "ZbZSe6N_BXs" },
    { title: "Kids Party Music", url: "https://www.youtube.com/watch?v=y6Sxv-sUYtM", id: "y6Sxv-sUYtM" },
    { title: "Energetic Dance Music", url: "https://www.youtube.com/watch?v=kJQP7kiw5Fk", id: "kJQP7kiw5Fk" },
    { title: "Fun Background Music", url: "https://www.youtube.com/watch?v=bM7SZ5SBzyY", id: "bM7SZ5SBzyY" },
    { title: "Uplifting Instrumental", url: "https://www.youtube.com/watch?v=lTRiuFIWV54", id: "lTRiuFIWV54" },
    { title: "Cheerful Pop Music", url: "https://www.youtube.com/watch?v=09R8_2nJtjg", id: "09R8_2nJtjg" },
    { title: "Playful Kids Songs", url: "https://www.youtube.com/watch?v=_OBlgSz8sSM", id: "_OBlgSz8sSM" },
  ])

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

      // Improved configuration for better speech detection
      recognitionRef.current.continuous = true // Changed from false to true
      recognitionRef.current.interimResults = true // Changed from false to true
      recognitionRef.current.lang = "en-US"
      recognitionRef.current.maxAlternatives = 3 // Add multiple alternatives

      // Add these new properties for better detection
      if ("webkitSpeechRecognition" in window) {
        recognitionRef.current.serviceURI = "wss://www.google.com/speech-api/full-duplex/v1/up"
      }

      recognitionRef.current.onstart = () => {
        console.log("🤖 AI Voice recognition started")
        setIsListening(true)
        setError("")
      }

      recognitionRef.current.onresult = (event: any) => {
        let finalTranscript = ""
        let interimTranscript = ""

        // Process all results
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript
          if (event.results[i].isFinal) {
            finalTranscript += transcript
          } else {
            interimTranscript += transcript
          }
        }

        // Use final transcript if available, otherwise use interim
        const transcriptToUse = finalTranscript.trim() || interimTranscript.trim()

        if (transcriptToUse) {
          console.log("🗣️ User said:", transcriptToUse)
          setLastCommand(transcriptToUse)

          // Only process final results to avoid duplicate commands
          if (finalTranscript.trim()) {
            processWithAI(finalTranscript.trim())
          }
        }
      }

      recognitionRef.current.onerror = (event: any) => {
        console.log("❌ Speech error:", event.error)
        setIsListening(false)
        setIsProcessing(false)

        switch (event.error) {
          case "not-allowed":
            setError("Microphone access denied. Please allow microphone access and refresh the page.")
            break
          case "no-speech":
            // Don't show error for no-speech, just restart
            console.log("No speech detected, restarting...")
            if (voiceEnabled) {
              setTimeout(() => startListening(), 1000)
            }
            break
          case "audio-capture":
            setError("No microphone found. Please check your microphone connection.")
            break
          case "network":
            setError("Network error. Check your internet connection.")
            break
          case "aborted":
            // Don't show error for aborted, it's usually intentional
            console.log("Speech recognition aborted")
            break
          default:
            setError(`Speech recognition error: ${event.error}. Try refreshing the page.`)
        }
      }

      recognitionRef.current.onend = () => {
        console.log("🔇 Voice recognition ended")
        setIsListening(false)

        // Auto-restart if enabled and no critical error
        if (voiceEnabled && !error) {
          restartTimeoutRef.current = setTimeout(() => {
            startListening()
          }, 500) // Reduced delay from 2000ms to 500ms
        }
      }
    } catch (err) {
      console.error("Failed to initialize speech recognition:", err)
      setError("Failed to initialize voice recognition. Please refresh the page.")
    }

    return () => {
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current)
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch (e) {
          console.log("Error stopping recognition:", e)
        }
      }
    }
  }, [isSupported, voiceEnabled, error])

  // AI-powered command processing with playlist support
  const processWithAI = async (userInput: string) => {
    setIsProcessing(true)

    try {
      const lowerInput = userInput.toLowerCase()

      let response = ""
      let action = "NONE"
      let data = null

      // Check for YouTube URL first
      const youtubeRegex = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/i
      const urlMatch = userInput.match(youtubeRegex)

      if (urlMatch) {
        const videoId = extractVideoId(userInput)
        const songExists = playlist.some((song) => song.id === videoId)

        if (songExists) {
          response = "That song is already in your playlist!"
          action = "NONE"
        } else {
          response = "I found a YouTube URL! Adding it to your playlist now."
          action = "ADD_TO_PLAYLIST"
          data = { url: userInput }
        }
      }
      // Playlist management commands
      else if (lowerInput.includes("add") && (lowerInput.includes("song") || lowerInput.includes("music"))) {
        if (lowerInput.includes("random") || lowerInput.includes("suggest")) {
          const randomSongs = suggestedVideos.filter((song) => !playlist.some((p) => p.id === song.id)).slice(0, 3)
          if (randomSongs.length > 0) {
            response = `Adding ${randomSongs.length} songs to your playlist!`
            action = "ADD_MULTIPLE_SONGS"
            data = { songs: randomSongs }
          } else {
            response = "All suggested songs are already in your playlist!"
            action = "NONE"
          }
        } else {
          response = "I can add songs to your playlist! Say 'add random songs' or provide a YouTube URL."
          action = "NONE"
        }
      }
      // Create playlist commands
      else if (lowerInput.includes("create") && lowerInput.includes("playlist")) {
        const randomSongs = suggestedVideos.slice(0, 5)
        response = "Creating a new playlist with 5 great songs for Musical Chairs!"
        action = "CREATE_PLAYLIST"
        data = { songs: randomSongs }
      }
      // Next song commands
      else if (lowerInput.includes("next") && lowerInput.includes("song")) {
        if (playlist.length > 1) {
          response = "Switching to the next song in the playlist!"
          action = "NEXT_SONG"
        } else {
          response = "You need more songs in your playlist to skip to the next one."
          action = "NONE"
        }
      }
      // Shuffle playlist commands
      else if (lowerInput.includes("shuffle") && lowerInput.includes("playlist")) {
        if (playlist.length > 1) {
          response = "Shuffling your playlist for variety!"
          action = "SHUFFLE_PLAYLIST"
        } else {
          response = "You need at least 2 songs to shuffle the playlist."
          action = "NONE"
        }
      }
      // Clear playlist commands
      else if (lowerInput.includes("clear") && lowerInput.includes("playlist")) {
        if (playlist.length > 0) {
          response = "Clearing the playlist. You can add new songs anytime!"
          action = "CLEAR_PLAYLIST"
        } else {
          response = "The playlist is already empty."
          action = "NONE"
        }
      }
      // Load music requests (now adds to playlist)
      else if (lowerInput.includes("load") && (lowerInput.includes("music") || lowerInput.includes("random"))) {
        if (playlist.length === 0) {
          const randomSongs = suggestedVideos.slice(0, 3)
          response = "Loading 3 songs to start your playlist!"
          action = "CREATE_PLAYLIST"
          data = { songs: randomSongs }
        } else {
          const randomVideo = suggestedVideos.find((song) => !playlist.some((p) => p.id === song.id))
          if (randomVideo) {
            response = `Adding "${randomVideo.title}" to your playlist!`
            action = "ADD_TO_PLAYLIST"
            data = { song: randomVideo }
          } else {
            response = "All my suggested songs are already in your playlist!"
            action = "NONE"
          }
        }
      }
      // Start game
      else if (lowerInput.includes("start")) {
        if (playlist.length === 0 && !videoId) {
          response = "I need to create a playlist first! Say 'create playlist' or 'load music'."
          action = "NONE"
        } else if (gameStarted) {
          response = "Game is already running!"
          action = "NONE"
        } else {
          response = "Starting the game with your playlist! Get ready everyone!"
          action = "START_GAME"
        }
      }
      // Stop game
      else if (lowerInput.includes("stop")) {
        if (gameStarted) {
          response = "Stopping the game."
          action = "STOP_GAME"
        } else {
          response = "No game is running."
          action = "NONE"
        }
      }
      // Next round
      else if (lowerInput.includes("next") && lowerInput.includes("round")) {
        if (!gameStarted) {
          response = "No game is running."
          action = "NONE"
        } else if (isTimerActive) {
          response = "Wait for the current round to finish."
          action = "NONE"
        } else {
          response = "Starting next round!"
          action = "NEXT_ROUND"
        }
      }
      // Pause
      else if (lowerInput.includes("pause")) {
        response = "Pausing music."
        action = "PAUSE_MUSIC"
      }
      // Play
      else if (lowerInput.includes("play") && !lowerInput.includes("game") && !lowerInput.includes("list")) {
        response = "Playing music."
        action = "PLAY_MUSIC"
      }
      // Status with playlist info
      else if (lowerInput.includes("status") || lowerInput.includes("how") || lowerInput.includes("what")) {
        if (gameStarted) {
          response = `We're in round ${currentRound} with ${playersRemaining} players. Playlist has ${playlist.length} songs. ${currentSong ? `Playing: ${currentSong.title}` : "No song playing."}`
          action = "STATUS"
        } else {
          response = `No game running. Playlist has ${playlist.length} songs. ${playlist.length > 0 ? "Ready to start!" : "Add songs to get started!"}`
          action = "STATUS"
        }
      }
      // Help
      else if (lowerInput.includes("help")) {
        response =
          "I can help with: 'create playlist', 'add songs', 'next song', 'shuffle playlist', 'start game', 'stop game', or 'next round'."
        action = "HELP"
      }
      // Greeting
      else if (lowerInput.includes("hello") || lowerInput.includes("hi") || lowerInput.includes("hey")) {
        response = "Hello! I'm your Musical Chairs AI with playlist support! Say 'create playlist' to get started."
        action = "NONE"
      }
      // Default
      else {
        response = "I didn't understand. Try 'create playlist', 'start game', 'next song', or 'help'."
        action = "NONE"
      }

      setAiResponse(response)

      // Add to conversation history
      setConversationHistory((prev) => [{ user: userInput, ai: response, timestamp: new Date() }, ...prev.slice(0, 4)])

      // Execute the action
      executeAction(action, data)

      // Speak the response
      speak(response)
    } catch (error) {
      console.error("AI processing error:", error)
      const fallbackResponse = "Sorry, something went wrong. Try again."
      setAiResponse(fallbackResponse)
      speak(fallbackResponse)
    } finally {
      setIsProcessing(false)
    }
  }

  // Execute the determined action
  const executeAction = (action: string, data?: any) => {
    console.log("Executing action:", action, data)

    switch (action) {
      case "ADD_TO_PLAYLIST":
        if (data?.url) {
          const videoId = extractVideoId(data.url)
          if (videoId) {
            const songExists = playlist.some((song) => song.id === videoId)
            if (!songExists) {
              const song = {
                id: videoId,
                title: `Song ${playlist.length + 1}`,
                url: data.url,
              }
              onAddSong(song)
              if (playlist.length === 0) {
                onLoadVideo(data.url)
              }
            }
          }
        } else if (data?.song) {
          const songExists = playlist.some((song) => song.id === data.song.id)
          if (!songExists) {
            onAddSong(data.song)
            if (playlist.length === 0) {
              onLoadVideo(data.song.url)
            }
          }
        }
        break
      case "ADD_MULTIPLE_SONGS":
        if (data?.songs) {
          data.songs.forEach((song: any) => onAddSong(song))
          if (playlist.length === 0) {
            onLoadVideo(data.songs[0].url)
          }
        }
        break
      case "CREATE_PLAYLIST":
        if (data?.songs) {
          onClearPlaylist()
          data.songs.forEach((song: any) => onAddSong(song))
          onLoadVideo(data.songs[0].url)
        }
        break
      case "NEXT_SONG":
        onNextSong()
        break
      case "SHUFFLE_PLAYLIST":
        onShufflePlaylist()
        break
      case "CLEAR_PLAYLIST":
        onClearPlaylist()
        break
      case "START_GAME":
        onStartGame()
        break
      case "STOP_GAME":
        onStopGame()
        break
      case "NEXT_ROUND":
        onNextRound()
        break
      case "PAUSE_MUSIC":
        onTogglePlayPause()
        break
      case "PLAY_MUSIC":
        onTogglePlayPause()
        break
      default:
        break
    }
  }

  // Extract video ID from YouTube URL
  const extractVideoId = (url: string) => {
    const regex = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/
    const match = url.match(regex)
    return match ? match[1] : ""
  }

  // Start listening function
  const startListening = () => {
    if (!recognitionRef.current || isListening || isProcessing) return

    try {
      // Clear any previous errors
      setError("")

      // Request microphone permission explicitly
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices
          .getUserMedia({ audio: true })
          .then(() => {
            console.log("Microphone access granted")
            recognitionRef.current.start()
          })
          .catch((err) => {
            console.error("Microphone access denied:", err)
            setError("Microphone access required. Please allow microphone access.")
          })
      } else {
        // Fallback for older browsers
        recognitionRef.current.start()
      }
    } catch (err) {
      console.error("Failed to start listening:", err)
      setError("Failed to start listening. Please try again.")
    }
  }

  // Text-to-speech
  const speak = (text: string) => {
    if (!speechEnabled) return

    try {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.rate = 0.9
      utterance.pitch = 1.1
      utterance.volume = 0.8
      utterance.lang = "en-US"
      window.speechSynthesis.speak(utterance)
    } catch (err) {
      console.error("Speech synthesis error:", err)
    }
  }

  // Test microphone function
  const testMicrophone = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })

      // Create audio context to test microphone levels
      const audioContext = new (window.AudioContext || window.webkitAudioContext)()
      const analyser = audioContext.createAnalyser()
      const microphone = audioContext.createMediaStreamSource(stream)
      const dataArray = new Uint8Array(analyser.frequencyBinCount)

      microphone.connect(analyser)
      analyser.fftSize = 256

      // Test for 3 seconds
      let maxVolume = 0
      const testDuration = 3000
      const startTime = Date.now()

      const checkVolume = () => {
        analyser.getByteFrequencyData(dataArray)
        const volume = Math.max(...dataArray)
        maxVolume = Math.max(maxVolume, volume)

        if (Date.now() - startTime < testDuration) {
          requestAnimationFrame(checkVolume)
        } else {
          // Clean up
          stream.getTracks().forEach((track) => track.stop())
          audioContext.close()

          if (maxVolume > 10) {
            speak("Microphone test successful! I can hear you clearly.")
            setError("")
          } else {
            setError("Microphone volume is very low. Please speak louder or check your microphone settings.")
          }
        }
      }

      speak("Testing microphone... Please say something.")
      checkVolume()
    } catch (err) {
      console.error("Microphone test failed:", err)
      setError("Microphone test failed. Please check your microphone permissions.")
    }
  }

  // Toggle voice control
  const toggleVoiceControl = () => {
    if (!isSupported) {
      speak("Voice control not supported in this browser")
      return
    }

    if (voiceEnabled) {
      setVoiceEnabled(false)
      setIsListening(false)
      setIsProcessing(false)
      setError("")
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current)
      }
      speak("AI voice control disabled")
    } else {
      setVoiceEnabled(true)
      setError("")
      speak("AI voice control with playlist support activated!")
      setTimeout(() => startListening(), 1000)
    }
  }

  return (
    <Card className="bg-white/10 backdrop-blur-md border-white/20">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Brain className="text-purple-400" />
          AI Voice Control
          <Sparkles className="text-yellow-400 w-4 h-4" />
          {voiceEnabled && (
            <Badge
              variant="secondary"
              className={
                isProcessing
                  ? "bg-purple-500/20 text-purple-300"
                  : isListening
                    ? "bg-green-500/20 text-green-300"
                    : "bg-yellow-500/20 text-yellow-300"
              }
            >
              {isProcessing ? "THINKING" : isListening ? "LISTENING" : "READY"}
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
            <p className="text-red-200 text-sm mt-1">Please use Chrome, Edge, or Safari for AI voice control.</p>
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
            <span className="text-white font-medium">AI Voice Assistant</span>
            <Button
              onClick={toggleVoiceControl}
              disabled={!isSupported}
              variant={voiceEnabled ? "default" : "outline"}
              className={
                voiceEnabled
                  ? "bg-purple-600 hover:bg-purple-700 text-white"
                  : "border-white/30 text-white hover:bg-white/20 bg-transparent"
              }
            >
              {voiceEnabled ? (
                <>
                  <Brain className={`w-4 h-4 mr-2 ${isProcessing ? "animate-pulse" : ""}`} />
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
            <span className="text-white font-medium">AI Responses</span>
            <Button
              onClick={() => {
                setSpeechEnabled(!speechEnabled)
                if (!speechEnabled) speak("AI voice responses enabled")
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

        {/* AI Status */}
        {voiceEnabled && (
          <div className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 p-3 rounded-lg border border-purple-400/30">
            <div className="text-purple-300 font-semibold mb-2 flex items-center gap-2">
              <Brain className="w-4 h-4" />
              AI Status
            </div>
            <div className="text-sm text-gray-300">
              {isProcessing
                ? "🧠 Processing your command..."
                : isListening
                  ? "🎤 Listening for playlist & game commands..."
                  : "💭 Ready for your command"}
            </div>
            {lastCommand && (
              <div className="mt-2 text-xs">
                <span className="text-gray-400">You said:</span>
                <div className="text-green-300 font-mono">"{lastCommand}"</div>
              </div>
            )}
            {aiResponse && (
              <div className="mt-2 text-xs">
                <span className="text-gray-400">AI responded:</span>
                <div className="text-purple-300 italic">"{aiResponse}"</div>
              </div>
            )}
          </div>
        )}

        {/* Playlist Commands */}
        <div className="bg-white/5 p-3 rounded-lg border border-white/10">
          <h4 className="text-white font-semibold mb-2 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-yellow-400" />
            Playlist Voice Commands
          </h4>
          <div className="space-y-1 text-sm text-gray-300">
            <div>• "Create playlist" - Make a new playlist</div>
            <div>• "Add random songs" - Add suggested songs</div>
            <div>• "Next song" - Skip to next track</div>
            <div>• "Shuffle playlist" - Randomize order</div>
            <div>• "Clear playlist" - Remove all songs</div>
            <div>• Speak YouTube URLs - Add to playlist</div>
          </div>
        </div>

        {/* Game Commands */}
        <div className="bg-white/5 p-3 rounded-lg border border-white/10">
          <h4 className="text-white font-semibold mb-2">Game Commands</h4>
          <div className="space-y-1 text-sm text-gray-300">
            <div>• "Start game" - Begin Musical Chairs</div>
            <div>• "Stop game" - End current game</div>
            <div>• "Next round" - Continue to next round</div>
            <div>• "What's the status?" - Get game info</div>
          </div>
        </div>

        {/* Conversation History */}
        {conversationHistory.length > 0 && (
          <div className="bg-white/5 p-3 rounded-lg border border-white/10 max-h-32 overflow-y-auto">
            <h4 className="text-white font-semibold mb-2">Recent Conversation</h4>
            <div className="space-y-2">
              {conversationHistory.map((conv, index) => (
                <div key={index} className="text-xs">
                  <div className="text-green-300">You: "{conv.user}"</div>
                  <div className="text-purple-300">AI: "{conv.ai}"</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Manual Controls */}
        {voiceEnabled && (
          <div className="flex gap-2">
            <Button
              onClick={startListening}
              disabled={isListening || isProcessing}
              size="sm"
              variant="outline"
              className="border-purple-400/30 text-purple-300 hover:bg-purple-400/20 bg-transparent flex-1"
            >
              {isListening ? "Listening..." : isProcessing ? "Processing..." : "Listen Now"}
            </Button>
            <Button
              onClick={testMicrophone}
              size="sm"
              variant="outline"
              className="border-green-400/30 text-green-300 hover:bg-green-400/20 bg-transparent flex-1"
            >
              Test Mic
            </Button>
          </div>
        )}

        {!voiceEnabled && isSupported && (
          <div className="text-center text-gray-400 py-4">
            <Brain className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Click "ON" to enable AI voice control</p>
            <p className="text-xs mt-1">Now with playlist management support!</p>
          </div>
        )}

        {/* Speech Recognition Tips */}
        <div className="bg-white/5 p-3 rounded-lg border border-white/10">
          <h4 className="text-white font-semibold mb-2">Speech Tips</h4>
          <div className="space-y-1 text-sm text-gray-300">
            <div>• Speak clearly and at normal volume</div>
            <div>• Wait for the "LISTENING" badge before speaking</div>
            <div>• Use short, simple commands</div>
            <div>• Ensure microphone permissions are allowed</div>
            <div>• Try the "Test Mic" button to check audio levels</div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
