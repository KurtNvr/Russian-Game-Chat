'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { AudioDeviceService } from '@/lib/webrtc/AudioDeviceService'
import { Volume2, Mic, Headphones, Play, Square, ChevronDown } from 'lucide-react'

// Кастомный слайдер
function CustomSlider({
  value,
  onValueChange,
  max = 100,
  step = 1,
  className = ""
}: {
  value: number[]
  onValueChange: (value: number[]) => void
  max?: number
  step?: number
  className?: string
}) {
  const [currentValue, setCurrentValue] = useState(value[0])

  useEffect(() => {
    setCurrentValue(value[0])
  }, [value])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = Number(e.target.value)
    setCurrentValue(newValue)
    onValueChange([newValue])
  }

  return (
    <div className={`w-full ${className}`}>
      <input
        type="range"
        min="0"
        max={max}
        step={step}
        value={currentValue}
        onChange={handleChange}
        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
        style={{
          background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${(currentValue / max) * 100}%, #374151 ${(currentValue / max) * 100}%, #374151 100%)`
        }}
      />
    </div>
  )
}

// Кастомный переключатель
function CustomSwitch({
  checked,
  onCheckedChange,
  id,
  className = ""
}: {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  id?: string
  className?: string
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
        checked ? 'bg-blue-600' : 'bg-gray-600'
      } ${className}`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  )
}

// Кастомный селект
function CustomSelect({
  value,
  onValueChange,
  placeholder = "Выберите...",
  children
}: {
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
  children: React.ReactNode
}) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between rounded-md border border-gray-600 bg-gray-700 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <span className={value ? 'text-white' : 'text-gray-400'}>
          {value ? children : placeholder}
        </span>
        <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 rounded-md border border-gray-600 bg-gray-700 shadow-lg">
          <div className="py-1">
            {children}
          </div>
        </div>
      )}
    </div>
  )
}

// Кастомный элемент селекта
function CustomSelectItem({
  value,
  children,
  onSelect
}: {
  value: string
  children: React.ReactNode
  onSelect: (value: string) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(value)}
      className="w-full px-3 py-2 text-sm text-white text-left hover:bg-gray-600 focus:bg-gray-600 focus:outline-none"
    >
      {children}
    </button>
  )
}

export function AudioSettings() {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [inputDevice, setInputDevice] = useState<string>('')
  const [outputDevice, setOutputDevice] = useState<string>('')
  const [isTesting, setIsTesting] = useState(false)
  const [audioLevel, setAudioLevel] = useState(0)
  const [settings, setSettings] = useState({
    noiseSuppression: true,
    echoCancellation: true,
    autoGainControl: true,
    inputVolume: 100,
    outputVolume: 100
  })

  // Исправлено: добавлены начальные значения для useRef
  const audioServiceRef = useRef<AudioDeviceService | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const animationRef = useRef<number | null>(null)

  useEffect(() => {
    audioServiceRef.current = new AudioDeviceService()
    initializeDevices()

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [])

  const initializeDevices = async () => {
    try {
      await audioServiceRef.current?.initialize()
      const allDevices = await audioServiceRef.current?.refreshDevices()
      setDevices(allDevices || [])

      const savedInput = audioServiceRef.current?.getSelectedInputDevice()
      const savedOutput = audioServiceRef.current?.getSelectedOutputDevice()

      setInputDevice(savedInput || '')
      setOutputDevice(savedOutput || '')
    } catch (error) {
      console.error('Failed to initialize audio devices:', error)
    }
  }

  const handleInputDeviceChange = async (deviceId: string) => {
    setInputDevice(deviceId)
    await audioServiceRef.current?.setInputDevice(deviceId)
  }

  const handleOutputDeviceChange = async (deviceId: string) => {
    setOutputDevice(deviceId)
    await audioServiceRef.current?.setOutputDevice(deviceId)
  }

  const startMicrophoneTest = async () => {
    if (isTesting) return

    try {
      setIsTesting(true)
      const analyser = await audioServiceRef.current?.testMicrophone(inputDevice)
      if (analyser) {
        analyserRef.current = analyser
        updateAudioLevel()
      } else {
        throw new Error('Не удалось получить анализатор аудио')
      }
    } catch (error) {
      console.error('Microphone test failed:', error)
      setIsTesting(false)
    }
  }

  const stopMicrophoneTest = () => {
    setIsTesting(false)
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current)
    }
  }

  const updateAudioLevel = () => {
    if (!analyserRef.current || !isTesting) return

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount)
    analyserRef.current.getByteFrequencyData(dataArray)

    let sum = 0
    for (const value of dataArray) {
      sum += value
    }

    const average = sum / dataArray.length / 256
    setAudioLevel(average * 100)

    animationRef.current = requestAnimationFrame(updateAudioLevel)
  }

  const inputDevices = devices.filter(d => d.kind === 'audioinput')
  const outputDevices = devices.filter(d => d.kind === 'audiooutput')

  // Получаем отображаемое имя для выбранного устройства
  const getSelectedDeviceName = (deviceId: string, devices: MediaDeviceInfo[]) => {
    const device = devices.find(d => d.deviceId === deviceId)
    return device?.label || `Устройство ${devices.findIndex(d => d.deviceId === deviceId) + 1}`
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Headphones className="h-5 w-5" />
          Настройки звука
        </CardTitle>
        <CardDescription>
          Настройте микрофон, наушники и параметры звука
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Устройство ввода */}
        <div className="space-y-3">
          <Label className="flex items-center gap-2">
            <Mic className="h-4 w-4" />
            Микрофон
          </Label>

          <CustomSelect
            value={inputDevice}
            onValueChange={handleInputDeviceChange}
            placeholder="Выберите микрофон"
          >
            {getSelectedDeviceName(inputDevice, inputDevices)}
            {inputDevices.map(device => (
              <CustomSelectItem
                key={device.deviceId}
                value={device.deviceId}
                onSelect={handleInputDeviceChange}
              >
                {device.label || `Микрофон ${inputDevices.indexOf(device) + 1}`}
              </CustomSelectItem>
            ))}
          </CustomSelect>

          {/* Тест микрофона */}
          <div className="flex items-center gap-3">
            <Button
              variant={isTesting ? "destructive" : "outline"}
              size="sm"
              onClick={isTesting ? stopMicrophoneTest : startMicrophoneTest}
              className="flex items-center gap-2"
            >
              {isTesting ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isTesting ? 'Остановить тест' : 'Тест микрофона'}
            </Button>

            {isTesting && (
              <div className="flex-1">
                <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-500 transition-all duration-100"
                    style={{ width: `${audioLevel}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Устройство вывода */}
        <div className="space-y-3">
          <Label className="flex items-center gap-2">
            <Headphones className="h-4 w-4" />
            Наушники/Динамики
          </Label>

          <CustomSelect
            value={outputDevice}
            onValueChange={handleOutputDeviceChange}
            placeholder="Выберите устройство вывода"
          >
            {getSelectedDeviceName(outputDevice, outputDevices)}
            {outputDevices.map(device => (
              <CustomSelectItem
                key={device.deviceId}
                value={device.deviceId}
                onSelect={handleOutputDeviceChange}
              >
                {device.label || `Динамики ${outputDevices.indexOf(device) + 1}`}
              </CustomSelectItem>
            ))}
          </CustomSelect>
        </div>

        {/* Настройки звука */}
        <div className="space-y-4">
          <Label>Параметры звука</Label>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="noise-suppression">Подавление шума</Label>
              <CustomSwitch
                id="noise-suppression"
                checked={settings.noiseSuppression}
                onCheckedChange={(checked) =>
                  setSettings(prev => ({ ...prev, noiseSuppression: checked }))
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="echo-cancellation">Эхоподавление</Label>
              <CustomSwitch
                id="echo-cancellation"
                checked={settings.echoCancellation}
                onCheckedChange={(checked) =>
                  setSettings(prev => ({ ...prev, echoCancellation: checked }))
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="auto-gain">Автоусиление</Label>
              <CustomSwitch
                id="auto-gain"
                checked={settings.autoGainControl}
                onCheckedChange={(checked) =>
                  setSettings(prev => ({ ...prev, autoGainControl: checked }))
                }
              />
            </div>
          </div>
        </div>

        {/* Громкость */}
        <div className="space-y-3">
          <Label className="flex items-center gap-2">
            <Volume2 className="h-4 w-4" />
            Громкость микрофона
          </Label>
          <CustomSlider
            value={[settings.inputVolume]}
            onValueChange={([value]) =>
              setSettings(prev => ({ ...prev, inputVolume: value }))
            }
            max={100}
            step={1}
            className="w-full"
          />
          <div className="text-sm text-gray-400 text-center">
            {settings.inputVolume}%
          </div>
        </div>

        {/* Информация о состоянии */}
        <div className="pt-4 border-t border-gray-600">
          <div className="text-sm text-gray-400 space-y-2">
            <div className="flex items-center justify-between">
              <span>Статус микрофона:</span>
              <span className={`flex items-center gap-1 ${
                isTesting ? 'text-green-400' : 'text-gray-400'
              }`}>
                <div className={`w-2 h-2 rounded-full ${
                  isTesting ? 'bg-green-400 animate-pulse' : 'bg-gray-400'
                }`} />
                {isTesting ? 'Тестируется' : 'Готов'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Устройств ввода:</span>
              <span className="text-blue-400">{inputDevices.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Устройств вывода:</span>
              <span className="text-blue-400">{outputDevices.length}</span>
            </div>
          </div>
        </div>

      </CardContent>
    </Card>
  )
}