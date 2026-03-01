import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useOrion } from './hooks/useOrion'
import ASSISTANT_CONFIG from './config'
import Orb from './components/Orb'
import WaveformBars from './components/WaveformBars'

const voices = ASSISTANT_CONFIG.voices || []

function MicIcon({ color = 'text-gray-500' }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={color}>
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
      <line x1="8" y1="23" x2="16" y2="23" />
    </svg>
  )
}

function StopIcon({ color = 'text-gray-500' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className={color}>
      <rect x="4" y="4" width="16" height="16" rx="2" />
    </svg>
  )
}

function SpinnerIcon({ color = 'text-gray-400' }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`${color} animate-spin`}>
      <path d="M12 2a10 10 0 0 1 10 10" />
    </svg>
  )
}

function ButtonIcon({ status, disabled }) {
  const color = disabled ? 'text-gray-300' : 'text-gray-500'
  if (status === 'listening') return <StopIcon color={color} />
  if (status === 'thinking') return <SpinnerIcon color={color} />
  return <MicIcon color={color} />
}

function App() {
  const [selectedVoice, setSelectedVoice] = useState(voices[0]?.voiceId || '')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)

  const {
    status,
    activate,
    supported,
    error,
    analyserRef,
  } = useOrion({ voiceId: selectedVoice })

  const statusText = {
    idle: 'Waiting',
    listening: 'Listening',
    thinking: 'Speaking',
    speaking: 'Speaking',
  }

  const selectedName = voices.find(v => v.voiceId === selectedVoice)?.name || ASSISTANT_CONFIG.name

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [dropdownOpen])

  const showPill = status === 'listening' || status === 'thinking'
  const isButtonDisabled = status === 'thinking' || status === 'speaking'

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center">
      {!supported && error ? (
        <div className="text-red-400 text-center max-w-md">
          <p className="text-lg font-semibold mb-2">Speech Recognition Not Supported</p>
          <p className="text-sm">{error}</p>
          <p className="text-sm mt-4">Please use Chrome or Edge browser.</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-6">
          <div className="relative inline-flex items-center gap-2" ref={dropdownRef}>
            <span className="text-lg font-light tracking-[0.3em] uppercase text-gray-400">
              {selectedName.toUpperCase()}
            </span>
            <button
              onClick={() => setDropdownOpen((o) => !o)}
              className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50 transition-colors cursor-pointer focus:outline-none"
              aria-label="Select voice"
            >
              <svg
                className="w-3.5 h-5 text-gray-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 8 12 3 18 8" />
                <polyline points="6 16 12 21 18 16" />
              </svg>
            </button>
            {dropdownOpen && (
              <div className="absolute top-full right-0 mt-2 min-w-[160px] bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50">
                {voices.map((v) => (
                  <button
                    key={v.voiceId}
                    onClick={() => {
                      setSelectedVoice(v.voiceId)
                      setDropdownOpen(false)
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 transition-colors flex items-center justify-between"
                  >
                    <span>{v.name}</span>
                    {v.voiceId === selectedVoice && (
                      <svg className="w-4 h-4 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Orb status={status} />

          <p className="text-gray-400 text-sm tracking-wide">
            {statusText[status]}
          </p>

          <div className="flex items-center justify-center h-12">
            <div className="flex items-center gap-2">
              <AnimatePresence>
                {showPill && (
                  <motion.div
                    key="pill"
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: 'auto', opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                    className="overflow-hidden"
                  >
                    <WaveformBars analyserRef={analyserRef} isActive={status === 'listening'} />
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                layout
                onClick={activate}
                disabled={isButtonDisabled}
                className={`w-12 h-12 shrink-0 rounded-full border flex items-center justify-center transition-colors focus:outline-none ${
                  isButtonDisabled
                    ? 'border-gray-200 cursor-not-allowed'
                    : 'border-gray-300 hover:bg-gray-50 cursor-pointer'
                }`}
                aria-label={status === 'listening' ? 'Stop listening' : 'Start listening'}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
              >
                <ButtonIcon status={status} disabled={isButtonDisabled} />
              </motion.button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
