// useVoiceInput.js — Custom hook for browser voice input.
// Uses MediaRecorder to capture audio and ElevenLabs STT to transcribe it.
// Returns transcript, listening state, and control functions.

import { useState, useRef, useCallback } from 'react'
import { transcribe } from '../api/speechToText'

/**
 * useVoiceInput
 *
 * A React hook that provides voice input via MediaRecorder + ElevenLabs STT.
 * Records audio from the microphone, then sends it to ElevenLabs for
 * transcription. Works in any modern browser with MediaRecorder support.
 *
 * Returns:
 * - transcript: The recognized text from speech
 * - isListening: Boolean indicating if currently recording
 * - startListening: Function to begin recording
 * - stopListening: Function to stop recording
 * - supported: Boolean indicating if browser supports MediaRecorder
 * - error: Error message string or null
 */
export function useVoiceInput() {
  const [transcript, setTranscript] = useState('')
  const [isListening, setIsListening] = useState(false)
  const [error, setError] = useState(null)

  const mediaRecorderRef = useRef(null)
  const chunksRef = useRef([])
  const streamRef = useRef(null)
  const timeoutRef = useRef(null)
  const audioContextRef = useRef(null)
  const analyserRef = useRef(null)

  const supported = !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder)

  const startListening = useCallback(async () => {
    if (!supported) {
      setError('MediaRecorder is not supported in this browser.')
      return
    }

    setTranscript('')
    setError(null)
    chunksRef.current = []

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      // Create AudioContext + AnalyserNode for real-time audio data
      const audioContext = new (window.AudioContext || window.webkitAudioContext)()
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.3
      const source = audioContext.createMediaStreamSource(stream)
      source.connect(analyser)
      audioContextRef.current = audioContext
      analyserRef.current = analyser

      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = async () => {
        clearTimeout(timeoutRef.current)

        // Release mic
        streamRef.current?.getTracks().forEach((track) => track.stop())
        streamRef.current = null

        // Clean up AudioContext
        if (audioContextRef.current) {
          audioContextRef.current.close()
          audioContextRef.current = null
        }
        analyserRef.current = null

        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' })
        chunksRef.current = []

        try {
          const text = await transcribe(audioBlob)
          console.log('Speech recognized:', text)
          setTranscript(text)
        } catch (err) {
          console.error('ElevenLabs STT error:', err)
          setError(err.message || 'Speech recognition failed.')
        }

        setIsListening(false)
      }

      mediaRecorder.start()
      setIsListening(true)

      // Safety timeout: auto-stop after 20 seconds
      timeoutRef.current = setTimeout(() => {
        if (mediaRecorderRef.current?.state === 'recording') {
          mediaRecorderRef.current.stop()
        }
      }, 20000)
    } catch (err) {
      console.error('Error accessing microphone:', err)
      setError('Microphone not available. Check your permissions.')
      setIsListening(false)
    }
  }, [supported])

  const stopListening = useCallback(() => {
    clearTimeout(timeoutRef.current)

    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop()
    }
  }, [])

  return {
    transcript,
    isListening,
    startListening,
    stopListening,
    supported,
    error,
    analyserRef,
  }
}
