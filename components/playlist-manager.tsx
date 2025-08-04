"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Music, Plus, Trash2, Play, SkipForward, Shuffle, List, Star, Volume2 } from "lucide-react"

interface Song {
  id: string
  title: string
  url: string
  duration?: string
}

interface PlaylistManagerProps {
  currentSong: Song | null
  playlist: Song[]
  isPlaying: boolean
  onAddSong: (song: Song) => void
  onRemoveSong: (songId: string) => void
  onPlaySong: (song: Song) => void
  onNextSong: () => void
  onShufflePlaylist: () => void
  onClearPlaylist: () => void
}

export function PlaylistManager({
  currentSong,
  playlist,
  isPlaying,
  onAddSong,
  onRemoveSong,
  onPlaySong,
  onNextSong,
  onShufflePlaylist,
  onClearPlaylist,
}: PlaylistManagerProps) {
  const [newSongUrl, setNewSongUrl] = useState("")
  const [newSongTitle, setNewSongTitle] = useState("")
  const [showAddForm, setShowAddForm] = useState(false)

  // Extract video ID from YouTube URL
  const extractVideoId = (url: string) => {
    const regex = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/i
    const match = url.match(regex)
    return match ? match[1] : ""
  }

  // Add song to playlist
  const handleAddSong = () => {
    if (!newSongUrl.trim()) {
      alert("Please enter a YouTube URL")
      return
    }

    const videoId = extractVideoId(newSongUrl)
    if (!videoId) {
      alert("Please enter a valid YouTube URL (youtube.com/watch?v=... or youtu.be/...)")
      return
    }

    // Check if song already exists
    const exists = playlist.some((song) => song.id === videoId)
    if (exists) {
      alert("This song is already in your playlist!")
      return
    }

    const song: Song = {
      id: videoId,
      title: newSongTitle.trim() || `Song ${playlist.length + 1}`,
      url: newSongUrl.trim(),
    }

    onAddSong(song)
    setNewSongUrl("")
    setNewSongTitle("")
    setShowAddForm(false)

    // Show success message
    console.log(`Added "${song.title}" to playlist!`)
  }

  // Predefined songs for quick adding
  const quickAddSongs = [
    {
      id: "ZbZSe6N_BXs",
      title: "Happy Upbeat Music",
      url: "https://www.youtube.com/watch?v=ZbZSe6N_BXs",
    },
    {
      id: "y6Sxv-sUYtM",
      title: "Kids Party Music",
      url: "https://www.youtube.com/watch?v=y6Sxv-sUYtM",
    },
    {
      id: "kJQP7kiw5Fk",
      title: "Energetic Dance Music",
      url: "https://www.youtube.com/watch?v=kJQP7kiw5Fk",
    },
    {
      id: "bM7SZ5SBzyY",
      title: "Fun Background Music",
      url: "https://www.youtube.com/watch?v=bM7SZ5SBzyY",
    },
    {
      id: "lTRiuFIWV54",
      title: "Uplifting Instrumental",
      url: "https://www.youtube.com/watch?v=lTRiuFIWV54",
    },
  ]

  return (
    <Card className="bg-black/40 border-white/20 backdrop-blur-xl">
      <CardHeader className="pb-4">
        <CardTitle className="text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <List className="text-purple-400" />
            Playlist
            <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30">{playlist.length} songs</Badge>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={onShufflePlaylist}
              disabled={playlist.length < 2}
              size="sm"
              variant="ghost"
              className="text-gray-400 hover:text-white hover:bg-white/10"
            >
              <Shuffle className="w-4 h-4" />
            </Button>
            <Button
              onClick={() => setShowAddForm(!showAddForm)}
              size="sm"
              variant="ghost"
              className="text-gray-400 hover:text-white hover:bg-white/10"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current Song Display */}
        {currentSong && (
          <div className="bg-gradient-to-r from-emerald-500/10 via-blue-500/10 to-purple-500/10 p-4 rounded-xl border border-emerald-400/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-emerald-500/20 to-blue-500/20 rounded-lg flex items-center justify-center">
                  {isPlaying ? (
                    <Volume2 className="w-5 h-5 text-emerald-400 animate-pulse" />
                  ) : (
                    <Music className="w-5 h-5 text-gray-400" />
                  )}
                </div>
                <div>
                  <div className="text-emerald-300 font-semibold text-sm">Now Playing</div>
                  <div className="text-white text-sm font-medium">{currentSong.title}</div>
                </div>
              </div>
              <Button
                onClick={onNextSong}
                disabled={playlist.length <= 1}
                size="sm"
                variant="ghost"
                className="text-white hover:bg-white/20"
              >
                <SkipForward className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Add Song Form */}
        {showAddForm && (
          <div className="bg-white/5 p-4 rounded-xl border border-white/10 space-y-3">
            <h4 className="text-white font-semibold flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Add New Song
            </h4>
            <div className="text-sm text-gray-400 mb-3">
              Paste a YouTube URL like: youtube.com/watch?v=... or youtu.be/...
            </div>
            <div className="space-y-3">
              <Input
                placeholder="Song title (optional)"
                value={newSongTitle}
                onChange={(e) => setNewSongTitle(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
              />
              <Input
                placeholder="https://www.youtube.com/watch?v=..."
                value={newSongUrl}
                onChange={(e) => setNewSongUrl(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
              />
              <div className="flex gap-2">
                <Button
                  onClick={handleAddSong}
                  disabled={!newSongUrl.trim()}
                  className="bg-gradient-to-r from-emerald-500 to-blue-500 hover:from-emerald-600 hover:to-blue-600 text-white flex-1"
                >
                  Add to Playlist
                </Button>
                <Button
                  onClick={() => setShowAddForm(false)}
                  variant="outline"
                  className="border-white/30 text-white hover:bg-white/10"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Add Suggestions */}
        {showAddForm && (
          <div className="bg-white/5 p-4 rounded-xl border border-white/10">
            <h4 className="text-white font-semibold mb-3 flex items-center gap-2">
              <Star className="w-4 h-4 text-yellow-400" />
              Quick Add
            </h4>
            <div className="grid grid-cols-1 gap-2">
              {quickAddSongs
                .filter((song) => !playlist.some((p) => p.id === song.id))
                .slice(0, 3)
                .map((song) => (
                  <button
                    key={song.id}
                    onClick={() => onAddSong(song)}
                    className="text-left p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors border border-white/10"
                  >
                    <div className="text-white text-sm font-medium">{song.title}</div>
                    <div className="text-gray-400 text-xs">Click to add</div>
                  </button>
                ))}
            </div>
          </div>
        )}

        {/* Playlist */}
        {playlist.length > 0 ? (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-white font-semibold">Your Playlist</h4>
              <Button
                onClick={onClearPlaylist}
                size="sm"
                className="bg-red-500/20 hover:bg-red-500/30 text-red-400 border-red-500/30 text-xs"
              >
                Clear All
              </Button>
            </div>
            {playlist.map((song, index) => (
              <div
                key={song.id}
                className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                  currentSong?.id === song.id
                    ? "border-emerald-400/50 bg-emerald-400/10"
                    : "border-white/10 bg-white/5 hover:bg-white/10"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="text-gray-400 text-sm font-mono w-6">{index + 1}.</div>
                  <div className="flex-1">
                    <div className="text-white text-sm font-medium">{song.title}</div>
                    <div className="text-gray-400 text-xs">{currentSong?.id === song.id ? "Now Playing" : "Ready"}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => onPlaySong(song)}
                    size="sm"
                    variant="ghost"
                    className="text-white hover:bg-white/20"
                  >
                    <Play className="w-4 h-4" />
                  </Button>
                  <Button
                    onClick={() => onRemoveSong(song.id)}
                    size="sm"
                    variant="ghost"
                    className="text-red-400 hover:bg-red-400/20"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-gray-400 py-12">
            <div className="w-16 h-16 mx-auto mb-4 bg-purple-500/10 rounded-2xl flex items-center justify-center">
              <Music className="w-8 h-8 text-purple-400" />
            </div>
            <p className="text-sm mb-2">No songs in playlist</p>
            <p className="text-xs">Add songs to get started!</p>
          </div>
        )}

        {/* Playlist Controls */}
        {playlist.length > 0 && (
          <div className="bg-white/5 p-4 rounded-xl border border-white/10">
            <h4 className="text-white font-semibold mb-2">Playlist Info</h4>
            <div className="text-sm text-gray-300 space-y-1">
              <div>• Songs will auto-advance during rounds</div>
              <div>• Use voice commands to control playback</div>
              <div>• Say "next song" to skip manually</div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
