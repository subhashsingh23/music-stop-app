"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  Settings,
  Volume2,
  Mic,
  Timer,
  Palette,
  Users,
  Gamepad2,
  Save,
  RotateCcw,
  Download,
  Upload,
} from "lucide-react"

interface SettingsData {
  // Audio Settings
  masterVolume: number
  speechVolume: number
  musicVolume: number
  soundEffects: boolean

  // Voice Settings
  voiceLanguage: string
  voiceSensitivity: number
  continuousListening: boolean
  voiceTimeout: number

  // Game Settings
  defaultPlayers: number
  autoAdvanceRounds: boolean
  showCountdown: boolean
  eliminationMode: "manual" | "auto"

  // Timer Settings
  timerMode: "progressive" | "equal" | "quick" | "custom"
  customRounds: Array<{ round: number; minTime: number; maxTime: number; color: string }>

  // Visual Settings
  theme: "dark" | "light" | "auto"
  animations: boolean
  particles: boolean
  backgroundEffects: boolean

  // Accessibility Settings
  highContrast: boolean
  largeText: boolean
  reduceMotion: boolean
  screenReader: boolean
}

interface SettingsPanelProps {
  isOpen: boolean
  onClose: () => void
  settings: SettingsData
  onSettingsChange: (settings: SettingsData) => void
}

export function SettingsPanel({ isOpen, onClose, settings, onSettingsChange }: SettingsPanelProps) {
  const [activeTab, setActiveTab] = useState("audio")
  const [tempSettings, setTempSettings] = useState<SettingsData>(settings)

  if (!isOpen) return null

  const updateSetting = (key: keyof SettingsData, value: any) => {
    setTempSettings((prev) => ({ ...prev, [key]: value }))
  }

  const saveSettings = () => {
    onSettingsChange(tempSettings)
    localStorage.setItem("musicalChairsSettings", JSON.stringify(tempSettings))
    onClose()
  }

  const resetSettings = () => {
    const defaultSettings: SettingsData = {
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
      eliminationMode: "auto",
      timerMode: "progressive",
      customRounds: [
        { round: 1, minTime: 15, maxTime: 30, color: "green" },
        { round: 2, minTime: 10, maxTime: 25, color: "blue" },
        { round: 3, minTime: 8, maxTime: 20, color: "purple" },
        { round: 4, minTime: 5, maxTime: 15, color: "orange" },
        { round: 5, minTime: 3, maxTime: 12, color: "red" },
      ],
      theme: "dark",
      animations: true,
      particles: true,
      backgroundEffects: true,
      highContrast: false,
      largeText: false,
      reduceMotion: false,
      screenReader: false,
    }
    setTempSettings(defaultSettings)
  }

  const exportSettings = () => {
    const dataStr = JSON.stringify(tempSettings, null, 2)
    const dataBlob = new Blob([dataStr], { type: "application/json" })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement("a")
    link.href = url
    link.download = "musical-chairs-settings.json"
    link.click()
    URL.revokeObjectURL(url)
  }

  const importSettings = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const importedSettings = JSON.parse(e.target?.result as string)
          setTempSettings(importedSettings)
        } catch (error) {
          alert("Invalid settings file")
        }
      }
      reader.readAsText(file)
    }
  }

  const tabs = [
    { id: "audio", label: "Audio", icon: Volume2 },
    { id: "voice", label: "Voice", icon: Mic },
    { id: "game", label: "Game", icon: Gamepad2 },
    { id: "timer", label: "Timer", icon: Timer },
    { id: "visual", label: "Visual", icon: Palette },
    { id: "accessibility", label: "Accessibility", icon: Users },
  ]

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-4xl max-h-[90vh] bg-white/10 backdrop-blur-md border-white/20 overflow-hidden">
        <CardHeader className="border-b border-white/20">
          <CardTitle className="text-white flex items-center gap-2">
            <Settings className="text-blue-400" />
            Settings
            <Badge variant="secondary" className="ml-auto">
              v1.0
            </Badge>
          </CardTitle>
        </CardHeader>

        <div className="flex h-[600px]">
          {/* Sidebar */}
          <div className="w-48 border-r border-white/20 bg-white/5">
            <div className="p-4 space-y-2">
              {tabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-all ${
                      activeTab === tab.id
                        ? "bg-blue-500/20 text-blue-300 border border-blue-400/30"
                        : "text-gray-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <CardContent className="p-6">
              {/* Audio Settings */}
              {activeTab === "audio" && (
                <div className="space-y-6">
                  <h3 className="text-xl font-semibold text-white mb-4">Audio Settings</h3>

                  <div className="space-y-4">
                    <div>
                      <Label className="text-white">Master Volume</Label>
                      <div className="flex items-center gap-4 mt-2">
                        <Slider
                          value={[tempSettings.masterVolume]}
                          onValueChange={([value]) => updateSetting("masterVolume", value)}
                          max={100}
                          step={1}
                          className="flex-1"
                        />
                        <span className="text-white w-12 text-right">{tempSettings.masterVolume}%</span>
                      </div>
                    </div>

                    <div>
                      <Label className="text-white">Speech Volume</Label>
                      <div className="flex items-center gap-4 mt-2">
                        <Slider
                          value={[tempSettings.speechVolume]}
                          onValueChange={([value]) => updateSetting("speechVolume", value)}
                          max={100}
                          step={1}
                          className="flex-1"
                        />
                        <span className="text-white w-12 text-right">{tempSettings.speechVolume}%</span>
                      </div>
                    </div>

                    <div>
                      <Label className="text-white">Music Volume</Label>
                      <div className="flex items-center gap-4 mt-2">
                        <Slider
                          value={[tempSettings.musicVolume]}
                          onValueChange={([value]) => updateSetting("musicVolume", value)}
                          max={100}
                          step={1}
                          className="flex-1"
                        />
                        <span className="text-white w-12 text-right">{tempSettings.musicVolume}%</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="text-white">Sound Effects</Label>
                      <Switch
                        checked={tempSettings.soundEffects}
                        onCheckedChange={(checked) => updateSetting("soundEffects", checked)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Voice Settings */}
              {activeTab === "voice" && (
                <div className="space-y-6">
                  <h3 className="text-xl font-semibold text-white mb-4">Voice Settings</h3>

                  <div className="space-y-4">
                    <div>
                      <Label className="text-white">Voice Language</Label>
                      <Select
                        value={tempSettings.voiceLanguage}
                        onValueChange={(value) => updateSetting("voiceLanguage", value)}
                      >
                        <SelectTrigger className="bg-white/20 border-white/30 text-white mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="en-US">English (US)</SelectItem>
                          <SelectItem value="en-GB">English (UK)</SelectItem>
                          <SelectItem value="es-ES">Spanish</SelectItem>
                          <SelectItem value="fr-FR">French</SelectItem>
                          <SelectItem value="de-DE">German</SelectItem>
                          <SelectItem value="it-IT">Italian</SelectItem>
                          <SelectItem value="pt-BR">Portuguese</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="text-white">Voice Sensitivity</Label>
                      <div className="flex items-center gap-4 mt-2">
                        <Slider
                          value={[tempSettings.voiceSensitivity]}
                          onValueChange={([value]) => updateSetting("voiceSensitivity", value)}
                          max={100}
                          step={1}
                          className="flex-1"
                        />
                        <span className="text-white w-12 text-right">{tempSettings.voiceSensitivity}%</span>
                      </div>
                    </div>

                    <div>
                      <Label className="text-white">Voice Timeout (seconds)</Label>
                      <Input
                        type="number"
                        value={tempSettings.voiceTimeout}
                        onChange={(e) => updateSetting("voiceTimeout", Number.parseInt(e.target.value))}
                        className="bg-white/20 border-white/30 text-white mt-2"
                        min="1"
                        max="30"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="text-white">Continuous Listening</Label>
                      <Switch
                        checked={tempSettings.continuousListening}
                        onCheckedChange={(checked) => updateSetting("continuousListening", checked)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Game Settings */}
              {activeTab === "game" && (
                <div className="space-y-6">
                  <h3 className="text-xl font-semibold text-white mb-4">Game Settings</h3>

                  <div className="space-y-4">
                    <div>
                      <Label className="text-white">Default Number of Players</Label>
                      <Input
                        type="number"
                        value={tempSettings.defaultPlayers}
                        onChange={(e) => updateSetting("defaultPlayers", Number.parseInt(e.target.value))}
                        className="bg-white/20 border-white/30 text-white mt-2"
                        min="2"
                        max="50"
                      />
                    </div>

                    <div>
                      <Label className="text-white">Elimination Mode</Label>
                      <Select
                        value={tempSettings.eliminationMode}
                        onValueChange={(value) => updateSetting("eliminationMode", value)}
                      >
                        <SelectTrigger className="bg-white/20 border-white/30 text-white mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="auto">Automatic</SelectItem>
                          <SelectItem value="manual">Manual</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="text-white">Auto-Advance Rounds</Label>
                      <Switch
                        checked={tempSettings.autoAdvanceRounds}
                        onCheckedChange={(checked) => updateSetting("autoAdvanceRounds", checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="text-white">Show Countdown</Label>
                      <Switch
                        checked={tempSettings.showCountdown}
                        onCheckedChange={(checked) => updateSetting("showCountdown", checked)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Timer Settings */}
              {activeTab === "timer" && (
                <div className="space-y-6">
                  <h3 className="text-xl font-semibold text-white mb-4">Timer Settings</h3>

                  <div className="space-y-4">
                    <div>
                      <Label className="text-white">Timer Mode</Label>
                      <Select
                        value={tempSettings.timerMode}
                        onValueChange={(value) => updateSetting("timerMode", value)}
                      >
                        <SelectTrigger className="bg-white/20 border-white/30 text-white mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="progressive">Progressive (Easy → Hard)</SelectItem>
                          <SelectItem value="equal">Equal Times</SelectItem>
                          <SelectItem value="quick">Quick Game</SelectItem>
                          <SelectItem value="custom">Custom</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {tempSettings.timerMode === "custom" && (
                      <div className="space-y-3">
                        <Label className="text-white">Custom Round Settings</Label>
                        {tempSettings.customRounds.map((round, index) => (
                          <div key={index} className="bg-white/5 p-3 rounded-lg border border-white/10">
                            <div className="flex items-center gap-4">
                              <span className="text-white font-medium w-16">Round {round.round}</span>
                              <div className="flex items-center gap-2">
                                <Input
                                  type="number"
                                  value={round.minTime}
                                  onChange={(e) => {
                                    const newRounds = [...tempSettings.customRounds]
                                    newRounds[index].minTime = Number.parseInt(e.target.value)
                                    updateSetting("customRounds", newRounds)
                                  }}
                                  className="bg-white/20 border-white/30 text-white w-20"
                                  min="1"
                                />
                                <span className="text-gray-300">-</span>
                                <Input
                                  type="number"
                                  value={round.maxTime}
                                  onChange={(e) => {
                                    const newRounds = [...tempSettings.customRounds]
                                    newRounds[index].maxTime = Number.parseInt(e.target.value)
                                    updateSetting("customRounds", newRounds)
                                  }}
                                  className="bg-white/20 border-white/30 text-white w-20"
                                  min="1"
                                />
                                <span className="text-gray-300">sec</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Visual Settings */}
              {activeTab === "visual" && (
                <div className="space-y-6">
                  <h3 className="text-xl font-semibold text-white mb-4">Visual Settings</h3>

                  <div className="space-y-4">
                    <div>
                      <Label className="text-white">Theme</Label>
                      <Select value={tempSettings.theme} onValueChange={(value) => updateSetting("theme", value)}>
                        <SelectTrigger className="bg-white/20 border-white/30 text-white mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="dark">Dark</SelectItem>
                          <SelectItem value="light">Light</SelectItem>
                          <SelectItem value="auto">Auto</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="text-white">Animations</Label>
                      <Switch
                        checked={tempSettings.animations}
                        onCheckedChange={(checked) => updateSetting("animations", checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="text-white">Particle Effects</Label>
                      <Switch
                        checked={tempSettings.particles}
                        onCheckedChange={(checked) => updateSetting("particles", checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="text-white">Background Effects</Label>
                      <Switch
                        checked={tempSettings.backgroundEffects}
                        onCheckedChange={(checked) => updateSetting("backgroundEffects", checked)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Accessibility Settings */}
              {activeTab === "accessibility" && (
                <div className="space-y-6">
                  <h3 className="text-xl font-semibold text-white mb-4">Accessibility Settings</h3>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label className="text-white">High Contrast</Label>
                      <Switch
                        checked={tempSettings.highContrast}
                        onCheckedChange={(checked) => updateSetting("highContrast", checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="text-white">Large Text</Label>
                      <Switch
                        checked={tempSettings.largeText}
                        onCheckedChange={(checked) => updateSetting("largeText", checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="text-white">Reduce Motion</Label>
                      <Switch
                        checked={tempSettings.reduceMotion}
                        onCheckedChange={(checked) => updateSetting("reduceMotion", checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="text-white">Screen Reader Support</Label>
                      <Switch
                        checked={tempSettings.screenReader}
                        onCheckedChange={(checked) => updateSetting("screenReader", checked)}
                      />
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-white/20 p-4 bg-white/5">
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <Button
                onClick={exportSettings}
                variant="outline"
                size="sm"
                className="border-white/30 text-white hover:bg-white/20 bg-transparent"
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
              <div className="relative">
                <input
                  type="file"
                  accept=".json"
                  onChange={importSettings}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="border-white/30 text-white hover:bg-white/20 bg-transparent"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Import
                </Button>
              </div>
              <Button
                onClick={resetSettings}
                variant="outline"
                size="sm"
                className="border-orange-400/30 text-orange-300 hover:bg-orange-400/20 bg-transparent"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset
              </Button>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={onClose}
                variant="outline"
                className="border-white/30 text-white hover:bg-white/20 bg-transparent"
              >
                Cancel
              </Button>
              <Button onClick={saveSettings} className="bg-blue-600 hover:bg-blue-700 text-white">
                <Save className="w-4 h-4 mr-2" />
                Save Settings
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
