"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Play, Pause, Square, Settings, Music, Timer, Users, Volume2, Mic, List, Zap, Crown, Star } from "lucide-react"
import { AnimatedBackground } from "@/components/animated-background"
import { ParticleEffect } from "@/components/particle-effect"
import { TimerDisplay } from "@/components/timer-display"
import { AIVoiceControl } from "@/components/ai-voice-control"
import { PlaylistManager } from "@/components/playlist-manager"
import { SettingsPanel } from "@/components/settings-panel"

declare global {
  interface Window {
    YT: any
    onYouTubeIframeAPIReady: () => void
    SpeechRecognition: any
    webkitSpeechRecognition: any
  }
}

interface Song {
  id: string
  title: string
  url: string
  duration?: string
}

export default function MusicalChairsApp() {
  const [isPlaying, setIsPlaying] = useState(false)
  const [timeLeft, setTimeLeft] = useState(0)
  const [isTimerActive, setIsTimerActive] = useState(false)
  const [youtubeUrl, setYoutubeUrl] = useState("")
  const [videoId, setVideoId] = useState("")
  const [showSettings, setShowSettings] = useState(false)
  const [gameStarted, setGameStarted] = useState(false)
  const [showStopEffect, setShowStopEffect] = useState(false)
  const [round, setRound] = useState(1)
  const [playersRemaining, setPlayersRemaining] = useState(8)
  const [roundSettings, setRoundSettings] = useState([
    { round: 1, minTime: 15, maxTime: 30, color: "green" },
    { round: 2, minTime: 10, maxTime: 25, color: "blue" },
    { round: 3, minTime: 8, maxTime: 20, color: "purple" },
    { round: 4, minTime: 5, maxTime: 15, color: "orange" },
    { round: 5, minTime: 3, maxTime: 12, color: "red" },
  ])
  const [presetMode, setPresetMode] = useState("progressive")

  // Settings state
  const [showSettingsPanel, setShowSettingsPanel] = useState(false)
  const [appSettings, setAppSettings] = useState({
    masterVolume: 80,
    speechVolume: 80,
    musicVolume: 70,
    soundEffects: true,
    voiceLanguage: "en-US",
    voiceSensitivity: 50,
    continuousListening: true,
    voiceTimeout: 5,
    defaultPlayers: 8,
    autoAdvanceRounds: false,
    showCountdown: true,
    eliminationMode: "auto" as "manual" | "auto",
    timerMode: "progressive" as "progressive" | "equal" | "quick" | "custom",
    customRounds: [
      { round: 1, minTime: 15, maxTime: 30, color: "green" },
      { round: 2, minTime: 10, maxTime: 25, color: "blue" },
      { round: 3, minTime: 8, maxTime: 20, color: "purple" },
      { round: 4, minTime: 5, maxTime: 15, color: "orange" },
      { round: 5, minTime: 3, maxTime: 12, color: "red" },
    ],
    theme: "dark" as "dark" | "light" | "auto",
    animations: true,
    particles: true,
    backgroundEffects: true,
    highContrast: false,
    largeText: false,
    reduceMotion: false,
    screenReader: false,
  })

  // Playlist state
  const [playlist, setPlaylist] = useState<Song[]>([])
  const [currentSong, setCurrentSong] = useState<Song | null>(null)
  const [currentSongIndex, setCurrentSongIndex] = useState(0)
  const [playerReady, setPlayerReady] = useState(false)

  const playerRef = useRef<any>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  // Load settings from localStorage
  useEffect(() => {
    const savedSettings = localStorage.getItem("musicalChairsSettings")
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings)
        setAppSettings(parsed)
        setPlayersRemaining(parsed.defaultPlayers)
      } catch (error) {
        console.log("Error loading settings:", error)
      }
    }
  }, [])

  // Initialize YouTube API
  useEffect(() => {
    // Check if YouTube API is already loaded
    if (window.YT && window.YT.Player) {
      console.log("YouTube API already loaded")
      return
    }

    // Check if script is already being loaded
    const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]')
    if (existingScript) {
      console.log("YouTube API script already exists")
      return
    }

    try {
      const tag = document.createElement("script")
      tag.src = "https://www.youtube.com/iframe_api"
      tag.async = true
      tag.defer = true

      // Find the first script tag safely
      const firstScriptTag = document.getElementsByTagName("script")[0]

      if (firstScriptTag && firstScriptTag.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag)
      } else {
        // Fallback: append to head if no script tags exist
        document.head.appendChild(tag)
      }

      window.onYouTubeIframeAPIReady = () => {
        console.log("YouTube API ready")
      }
    } catch (error) {
      console.error("Error loading YouTube API:", error)
      // Fallback: try appending to head
      try {
        const tag = document.createElement("script")
        tag.src = "https://www.youtube.com/iframe_api"
        tag.async = true
        tag.defer = true
        document.head.appendChild(tag)

        window.onYouTubeIframeAPIReady = () => {
          console.log("YouTube API ready (fallback)")
        }
      } catch (fallbackError) {
        console.error("Fallback YouTube API loading failed:", fallbackError)
      }
    }
  }, [])

  // Extract video ID from YouTube URL
  const extractVideoId = (url: string) => {
    const regex = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/
    const match = url.match(regex)
    return match ? match[1] : ""
  }

  // Safe player method calls
  const safePlayerCall = (method: string, ...args: any[]) => {
    if (playerRef.current && playerReady && typeof playerRef.current[method] === "function") {
      try {
        return playerRef.current[method](...args)
      } catch (error) {
        console.error(`Error calling ${method}:`, error)
        return null
      }
    } else {
      console.warn(`Player not ready or method ${method} not available`)
      return null
    }
  }

  // Load YouTube video and add to playlist
  const loadVideo = (url?: string) => {
    const urlToUse = url || youtubeUrl
    const id = extractVideoId(urlToUse)

    if (!id) {
      console.warn("Invalid YouTube URL:", urlToUse)
      return
    }

    setVideoId(id)
    setYoutubeUrl(urlToUse)
    setPlayerReady(false)

    // Clear the URL input after loading (only if using the input field)
    if (!url) {
      setYoutubeUrl("")
    }

    // Create song object and add to playlist if not already there
    const newSong: Song = {
      id: id,
      title: `Song ${playlist.length + 1}`, // Will be updated when video loads
      url: urlToUse,
    }

    // Add to playlist if not already there
    const songExists = playlist.some((song) => song.id === id)
    if (!songExists) {
      handleAddSong(newSong)
    }

    // Wait for YouTube API to be ready with better error handling
    const initializePlayer = () => {
      try {
        if (!window.YT || !window.YT.Player) {
          // YouTube API not ready yet, try again in 200ms
          setTimeout(initializePlayer, 200)
          return
        }

        // Destroy existing player safely
        if (playerRef.current) {
          try {
            if (typeof playerRef.current.destroy === "function") {
              playerRef.current.destroy()
            }
          } catch (error) {
            console.log("Error destroying previous player:", error)
          }
          playerRef.current = null
        }

        // Check if the YouTube player container exists
        const playerContainer = document.getElementById("youtube-player")
        if (!playerContainer) {
          console.error("YouTube player container not found")
          return
        }

        playerRef.current = new window.YT.Player("youtube-player", {
          height: "0",
          width: "0",
          videoId: id,
          playerVars: {
            autoplay: 0,
            controls: 0,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (event: any) => {
              console.log("Player ready for video:", id)
              setPlayerReady(true)

              // Try to get video title
              try {
                const videoData = event.target.getVideoData()
                const title = videoData?.title
                if (title) {
                  // Update song title in playlist
                  setPlaylist((prev) => prev.map((song) => (song.id === id ? { ...song, title: title } : song)))
                  if (currentSong?.id === id) {
                    setCurrentSong((prev) => (prev ? { ...prev, title: title } : prev))
                  }
                }
              } catch (error) {
                console.log("Could not get video title:", error)
              }
            },
            onStateChange: (event: any) => {
              try {
                if (event.data === window.YT.PlayerState.PLAYING) {
                  setIsPlaying(true)
                } else if (event.data === window.YT.PlayerState.PAUSED) {
                  setIsPlaying(false)
                } else if (event.data === window.YT.PlayerState.ENDED) {
                  // Auto-advance to next song in playlist
                  handleNextSong()
                }
              } catch (error) {
                console.error("Error handling state change:", error)
              }
            },
            onError: (event: any) => {
              console.error("YouTube player error:", event.data)
              setPlayerReady(false)

              // Handle specific error codes
              switch (event.data) {
                case 2:
                  console.error("Invalid video ID")
                  break
                case 5:
                  console.error("HTML5 player error")
                  break
                case 100:
                  console.error("Video not found")
                  break
                case 101:
                case 150:
                  console.error("Video not allowed to be played in embedded players")
                  break
                default:
                  console.error("Unknown player error")
              }
            },
          },
        })
      } catch (error) {
        console.error("Error creating YouTube player:", error)
        setPlayerReady(false)

        // Retry after a delay
        setTimeout(() => {
          console.log("Retrying player initialization...")
          initializePlayer()
        }, 1000)
      }
    }

    // Start initialization with a small delay to ensure DOM is ready
    setTimeout(initializePlayer, 100)
  }

  // Playlist management functions
  const handleAddSong = (song: Song) => {
    setPlaylist((prev) => {
      const exists = prev.some((s) => s.id === song.id)
      if (exists) return prev

      const newPlaylist = [...prev, song]

      // If this is the first song, set it as current and load it
      if (prev.length === 0) {
        setCurrentSong(song)
        setCurrentSongIndex(0)
        loadVideo(song.url)
      }

      return newPlaylist
    })
  }

  const handleRemoveSong = (songId: string) => {
    setPlaylist((prev) => {
      const newPlaylist = prev.filter((song) => song.id !== songId)

      // If we removed the current song, switch to the next one
      if (currentSong?.id === songId) {
        if (newPlaylist.length > 0) {
          const nextIndex = Math.min(currentSongIndex, newPlaylist.length - 1)
          const nextSong = newPlaylist[nextIndex]
          setCurrentSong(nextSong)
          setCurrentSongIndex(nextIndex)
          loadVideo(nextSong.url)
        } else {
          setCurrentSong(null)
          setCurrentSongIndex(0)
          setVideoId("")
          setPlayerReady(false)
        }
      } else {
        // Update current song index if needed
        const currentIndex = newPlaylist.findIndex((song) => song.id === currentSong?.id)
        if (currentIndex >= 0) {
          setCurrentSongIndex(currentIndex)
        }
      }

      return newPlaylist
    })
  }

  const handlePlaySong = (song: Song) => {
    const songIndex = playlist.findIndex((s) => s.id === song.id)
    if (songIndex >= 0) {
      setCurrentSong(song)
      setCurrentSongIndex(songIndex)
      loadVideo(song.url)
    }
  }

  const handleNextSong = () => {
    if (playlist.length <= 1) return

    const nextIndex = (currentSongIndex + 1) % playlist.length
    const nextSong = playlist[nextIndex]

    setCurrentSong(nextSong)
    setCurrentSongIndex(nextIndex)
    loadVideo(nextSong.url)
  }

  const handleShufflePlaylist = () => {
    if (playlist.length <= 1) return

    const shuffled = [...playlist].sort(() => Math.random() - 0.5)
    setPlaylist(shuffled)

    // Update current song index
    if (currentSong) {
      const newIndex = shuffled.findIndex((song) => song.id === currentSong.id)
      setCurrentSongIndex(newIndex)
    }
  }

  const handleClearPlaylist = () => {
    setPlaylist([])
    setCurrentSong(null)
    setCurrentSongIndex(0)
    setVideoId("")
    setPlayerReady(false)
    if (playerRef.current) {
      try {
        playerRef.current.destroy()
      } catch (error) {
        console.log("Error destroying player:", error)
      }
      playerRef.current = null
    }
  }

  // Start the musical chairs game
  const startGame = useCallback(() => {
    if (!playerReady || (!videoId && playlist.length === 0)) {
      console.warn("Player not ready or no video loaded")
      return
    }

    setGameStarted(true)
    setIsTimerActive(true)

    // Get current round settings
    const currentRoundIndex = Math.min(round - 1, roundSettings.length - 1)
    const currentSettings = roundSettings[currentRoundIndex]

    // Generate random time based on current round settings
    const randomTime =
      Math.floor(Math.random() * (currentSettings.maxTime - currentSettings.minTime + 1)) + currentSettings.minTime
    setTimeLeft(randomTime)

    console.log(`Starting Round ${round} with ${playersRemaining} players: ${randomTime} seconds`)

    // Start playing music
    const playResult = safePlayerCall("playVideo")
    if (playResult === null) {
      console.error("Failed to start playing video")
      setGameStarted(false)
      setIsTimerActive(false)
      return
    }

    // Start countdown
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Stop the music and show effect
          safePlayerCall("pauseVideo")
          setIsTimerActive(false)
          setShowStopEffect(true)
          setRound((r) => r + 1)

          // Simulate player elimination (remove 1-2 players randomly)
          setPlayersRemaining((p) => Math.max(1, p - (Math.random() > 0.5 ? 1 : 2)))

          // Hide effect after 3 seconds
          setTimeout(() => setShowStopEffect(false), 3000)

          if (timerRef.current) {
            clearInterval(timerRef.current)
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }, [playerReady, videoId, playlist.length, round, roundSettings, playersRemaining])

  // Manual play/pause
  const togglePlayPause = () => {
    if (!playerReady) {
      console.warn("Player not ready")
      return
    }

    if (isPlaying) {
      safePlayerCall("pauseVideo")
    } else {
      safePlayerCall("playVideo")
    }
  }

  // Stop game
  const stopGame = () => {
    if (playerReady) {
      safePlayerCall("pauseVideo")
    }
    if (timerRef.current) {
      clearInterval(timerRef.current)
    }
    setIsTimerActive(false)
    setGameStarted(false)
    setTimeLeft(0)
    setRound(1)
    setPlayersRemaining(8)
  }

  // Reset for next round
  const nextRound = () => {
    setShowStopEffect(false)

    // Auto-advance to next song in playlist for variety
    if (playlist.length > 1 && Math.random() > 0.5) {
      handleNextSong()
      // Wait a moment for the new song to load
      setTimeout(() => {
        if (playerReady) {
          startGame()
        }
      }, 2000)
    } else {
      startGame()
    }
  }

  // Update round settings
  const updateRoundSetting = (roundIndex: number, field: "minTime" | "maxTime", value: number) => {
    setRoundSettings((prev) =>
      prev.map((setting, index) => (index === roundIndex ? { ...setting, [field]: value } : setting)),
    )
  }

  // Add new round
  const addNewRound = () => {
    const newRound = {
      round: roundSettings.length + 1,
      minTime: 3,
      maxTime: 10,
      color: ["pink", "cyan", "yellow", "indigo"][Math.floor(Math.random() * 4)],
    }
    setRoundSettings((prev) => [...prev, newRound])
  }

  const generatePresetRounds = (mode: string) => {
    switch (mode) {
      case "progressive":
        return [
          { round: 1, minTime: 15, maxTime: 30, color: "green" },
          { round: 2, minTime: 10, maxTime: 25, color: "blue" },
          { round: 3, minTime: 8, maxTime: 20, color: "purple" },
          { round: 4, minTime: 5, maxTime: 15, color: "orange" },
          { round: 5, minTime: 3, maxTime: 12, color: "red" },
        ]
      case "equal":
        return [
          { round: 1, minTime: 10, maxTime: 20, color: "blue" },
          { round: 2, minTime: 10, maxTime: 20, color: "blue" },
          { round: 3, minTime: 10, maxTime: 20, color: "blue" },
          { round: 4, minTime: 10, maxTime: 20, color: "blue" },
          { round: 5, minTime: 10, maxTime: 20, color: "blue" },
        ]
      case "quick":
        return [
          { round: 1, minTime: 5, maxTime: 15, color: "orange" },
          { round: 2, minTime: 3, maxTime: 12, color: "red" },
          { round: 3, minTime: 2, maxTime: 8, color: "red" },
          { round: 4, minTime: 1, maxTime: 5, color: "red" },
          { round: 5, minTime: 1, maxTime: 3, color: "red" },
        ]
      default:
        return roundSettings
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 relative overflow-hidden">
      <AnimatedBackground />

      {showStopEffect && <ParticleEffect />}

      {/* Header */}
      <div className="relative z-10 border-b border-white/10 bg-black/20 backdrop-blur-xl">
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center">
                <Crown className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">Musical Chairs AI</h1>
                <p className="text-sm text-gray-400">Voice-Controlled Game Experience</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Badge variant="outline" className="border-emerald-400/50 text-emerald-400 bg-emerald-400/10">
                <Crown className="w-3 h-3 mr-1" />
                Round {round}
              </Badge>
              <Badge variant="outline" className="border-blue-400/50 text-blue-400 bg-blue-400/10">
                <Users className="w-3 h-3 mr-1" />
                {playersRemaining} Players
              </Badge>
              <Badge variant="outline" className="border-purple-400/50 text-purple-400 bg-purple-400/10">
                <Music className="w-3 h-3 mr-1" />
                {playlist.length} Songs
              </Badge>
              {playerReady && (
                <Badge variant="outline" className="border-green-400/50 text-green-400 bg-green-400/10">
                  <Zap className="w-3 h-3 mr-1" />
                  Ready
                </Badge>
              )}
              <Button
                onClick={() => setShowSettingsPanel(true)}
                variant="ghost"
                size="sm"
                className="text-gray-400 hover:text-white hover:bg-white/10"
              >
                <Settings className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 container mx-auto px-6 py-8">
        {/* Game Status Hero */}
        <div className="mb-8">
          <Card className="bg-gradient-to-r from-purple-500/10 via-blue-500/10 to-emerald-500/10 border-white/20 backdrop-blur-xl">
            <CardContent className="p-8">
              <div className="text-center">
                {!gameStarted && playlist.length === 0 && !videoId && (
                  <div className="text-gray-300">
                    <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-purple-500/20 to-blue-500/20 rounded-2xl flex items-center justify-center">
                      <Music className="w-10 h-10 text-purple-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Ready to Start?</h2>
                    <p className="text-gray-400">Create a playlist or add YouTube music to begin your game!</p>
                  </div>
                )}

                {(videoId || playlist.length > 0) && !gameStarted && playerReady && (
                  <div className="text-emerald-400">
                    <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-emerald-500/20 to-green-500/20 rounded-2xl flex items-center justify-center">
                      <Star className="w-10 h-10 text-emerald-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">All Set!</h2>
                    <p className="text-gray-400">Say "Start game" or click the button to begin</p>
                    {currentSong && <p className="text-sm text-emerald-400 mt-2">♪ {currentSong.title}</p>}
                  </div>
                )}

                {(videoId || playlist.length > 0) && !playerReady && (
                  <div className="text-yellow-400">
                    <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-yellow-500/20 to-orange-500/20 rounded-2xl flex items-center justify-center">
                      <Timer className="w-10 h-10 animate-spin" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Loading...</h2>
                    <p className="text-gray-400">Preparing your music player</p>
                  </div>
                )}

                {isTimerActive && (
                  <div className="text-yellow-400">
                    <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-yellow-500/20 to-red-500/20 rounded-2xl flex items-center justify-center animate-pulse">
                      <Volume2 className="w-10 h-10" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Music Playing!</h2>
                    <p className="text-gray-400">Dance around and get ready to find a chair...</p>
                    {currentSong && <p className="text-sm text-yellow-400 mt-2">♪ {currentSong.title}</p>}
                  </div>
                )}

                {gameStarted && !isTimerActive && timeLeft === 0 && (
                  <div className="text-red-400">
                    <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-red-500/20 to-pink-500/20 rounded-2xl flex items-center justify-center">
                      <Square className="w-10 h-10" />
                    </div>
                    <h2 className="text-4xl font-bold text-white mb-2 animate-bounce">MUSIC STOPPED!</h2>
                    <p className="text-xl text-red-400">Find a chair quickly!</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Left Column - Game Controls & Timer */}
          <div className="space-y-6">
            {/* Timer Display */}
            <Card className="bg-black/40 border-white/20 backdrop-blur-xl">
              <CardContent className="p-6">
                <TimerDisplay
                  timeLeft={timeLeft}
                  isActive={isTimerActive}
                  currentRound={round}
                  roundSettings={roundSettings}
                />
              </CardContent>
            </Card>

            {/* Game Controls */}
            <Card className="bg-black/40 border-white/20 backdrop-blur-xl">
              <CardHeader className="pb-4">
                <CardTitle className="text-white flex items-center gap-2">
                  <Zap className="text-emerald-400" />
                  Game Controls
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Player Count */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-300">Players Remaining</label>
                  <Input
                    type="number"
                    value={playersRemaining}
                    onChange={(e) => setPlayersRemaining(Math.max(1, Number(e.target.value)))}
                    className="bg-white/10 border-white/20 text-white h-12 text-lg font-semibold text-center"
                    min="1"
                    max="20"
                  />
                </div>

                {/* YouTube URL Input */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-300">Add YouTube Song</label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Paste YouTube URL here..."
                      value={youtubeUrl}
                      onChange={(e) => setYoutubeUrl(e.target.value)}
                      className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && youtubeUrl.trim()) {
                          loadVideo()
                        }
                      }}
                    />
                    <Button
                      onClick={() => loadVideo()}
                      disabled={!youtubeUrl.trim()}
                      className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white px-6"
                    >
                      Add
                    </Button>
                  </div>
                  <p className="text-xs text-gray-500">URL clears automatically after adding</p>
                </div>

                {/* Player Status */}
                {!playerReady && videoId && (
                  <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
                    <div className="text-yellow-400 text-sm flex items-center gap-2">
                      <Timer className="w-4 h-4 animate-spin" />
                      Loading YouTube player...
                    </div>
                  </div>
                )}

                {/* Game Buttons */}
                <div className="grid grid-cols-2 gap-3 pt-4">
                  <Button
                    onClick={startGame}
                    disabled={!playerReady || (!videoId && playlist.length === 0) || isTimerActive}
                    className="bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white h-12 disabled:opacity-50"
                  >
                    <Play className="w-4 h-4 mr-2" />
                    Start Game
                  </Button>

                  <Button
                    onClick={togglePlayPause}
                    disabled={!playerReady}
                    variant="outline"
                    className="border-white/30 text-white hover:bg-white/10 h-12 disabled:opacity-50 bg-transparent"
                  >
                    {isPlaying ? <Pause className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
                    {isPlaying ? "Pause" : "Play"}
                  </Button>

                  <Button
                    onClick={stopGame}
                    disabled={!gameStarted}
                    className="bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white h-12 disabled:opacity-50"
                  >
                    <Square className="w-4 h-4 mr-2" />
                    Stop Game
                  </Button>

                  {!isTimerActive && gameStarted && timeLeft === 0 && (
                    <Button
                      onClick={nextRound}
                      disabled={!playerReady}
                      className="bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white h-12"
                    >
                      Next Round
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Middle Column - Playlist */}
          <div>
            <PlaylistManager
              currentSong={currentSong}
              playlist={playlist}
              isPlaying={isPlaying}
              onAddSong={handleAddSong}
              onRemoveSong={handleRemoveSong}
              onPlaySong={handlePlaySong}
              onNextSong={handleNextSong}
              onShufflePlaylist={handleShufflePlaylist}
              onClearPlaylist={handleClearPlaylist}
            />
          </div>

          {/* Right Column - Voice Control */}
          <div>
            <AIVoiceControl
              onStartGame={startGame}
              onStopGame={stopGame}
              onNextRound={nextRound}
              onTogglePlayPause={togglePlayPause}
              gameStarted={gameStarted}
              isTimerActive={isTimerActive}
              videoId={videoId}
              currentRound={round}
              playersRemaining={playersRemaining}
              onLoadVideo={loadVideo}
              youtubeUrl={youtubeUrl}
              playlist={playlist}
              currentSong={currentSong}
              onAddSong={handleAddSong}
              onNextSong={handleNextSong}
              onShufflePlaylist={handleShufflePlaylist}
              onClearPlaylist={handleClearPlaylist}
            />
          </div>
        </div>

        {/* Game Instructions */}
        <div className="mt-8">
          <Card className="bg-black/20 border-white/10 backdrop-blur-xl">
            <CardContent className="p-6">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <Star className="text-yellow-400" />
                How to Play
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="text-center">
                  <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center mx-auto mb-2">
                    <List className="w-6 h-6 text-purple-400" />
                  </div>
                  <p className="text-sm text-gray-300">1. Create playlist</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center mx-auto mb-2">
                    <Zap className="w-6 h-6 text-blue-400" />
                  </div>
                  <p className="text-sm text-gray-300">2. Wait for "Ready"</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-emerald-500/20 rounded-xl flex items-center justify-center mx-auto mb-2">
                    <Mic className="w-6 h-6 text-emerald-400" />
                  </div>
                  <p className="text-sm text-gray-300">3. Enable voice control</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-yellow-500/20 rounded-xl flex items-center justify-center mx-auto mb-2">
                    <Play className="w-6 h-6 text-yellow-400" />
                  </div>
                  <p className="text-sm text-gray-300">4. Start the game</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center mx-auto mb-2">
                    <Square className="w-6 h-6 text-red-400" />
                  </div>
                  <p className="text-sm text-gray-300">5. Find a chair!</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Settings Panel */}
      <SettingsPanel
        isOpen={showSettingsPanel}
        onClose={() => setShowSettingsPanel(false)}
        settings={appSettings}
        onSettingsChange={(newSettings) => {
          setAppSettings(newSettings)
          setPlayersRemaining(newSettings.defaultPlayers)
        }}
      />

      {/* Hidden YouTube Player */}
      <div id="youtube-player" className="hidden"></div>

      {/* Stop Effect Overlay */}
      {showStopEffect && (
        <div className="fixed inset-0 bg-red-500/20 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="text-center">
            <div className="text-8xl font-bold text-white mb-4 animate-bounce">STOP!</div>
            <div className="text-2xl text-white">Find a chair now!</div>
          </div>
        </div>
      )}
    </div>
  )
}
