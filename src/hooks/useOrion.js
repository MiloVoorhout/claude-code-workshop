// useOrion.js — Main orchestrator hook for the ORION voice assistant.
// Coordinates useVoiceInput, claude.js, and elevenlabs.js into a
// single state machine: idle → listening → thinking → speaking → idle.
//
// STATE MACHINE FLOW:
// 1. idle: Waiting for user to activate
// 2. listening: Recording user speech via Web Speech API
// 3. thinking: Sending to Claude and streaming response
// 4. speaking: Playing Claude's response via ElevenLabs TTS
// 5. Back to idle, ready for next interaction
//
// This is the "brain" of ORION — the single hook that App.jsx needs to import
// to get the entire voice loop working.

import { useState, useRef, useCallback, useEffect } from 'react'
import { useVoiceInput } from './useVoiceInput'
import { sendMessage } from '../api/claude'
import { speak } from '../api/elevenlabs'

/**
 * useOrion
 *
 * The main orchestrator hook that ties together voice input, Claude AI,
 * and text-to-speech into a cohesive voice assistant experience.
 *
 * Returns:
 * - status: Current state ('idle' | 'listening' | 'thinking' | 'speaking')
 * - lastUserMessage: Last thing the user said
 * - lastAssistantMessage: Last thing Claude responded with
 * - streamingText: Partial Claude response as it streams in (for real-time display)
 * - activate: Function to toggle listening on/off
 * - supported: Boolean indicating if browser supports speech recognition
 * - error: Error message for unsupported browsers
 */
export function useOrion({ voiceId } = {}) {
  // ============================================================================
  // STATE
  // ============================================================================

  // The current state of the voice loop
  // idle: waiting for user interaction
  // listening: recording user speech
  // thinking: sending to Claude and receiving response
  // speaking: playing Claude's voice response
  const [status, setStatus] = useState('idle')

  // The last message the user spoke
  const [lastUserMessage, setLastUserMessage] = useState('')

  // The last message Claude responded with
  const [lastAssistantMessage, setLastAssistantMessage] = useState('')

  // Conversation history: array of {role: 'user'|'assistant', content: string}
  // We keep the last 10 messages to provide context without overwhelming Claude's
  // context window. This gives Claude memory of recent conversation while keeping
  // the API fast and cost-effective.
  const [conversationHistory, setConversationHistory] = useState([])

  // Streaming text as Claude responds (for real-time UI updates)
  // This gets built up chunk by chunk and cleared once speaking starts
  const [streamingText, setStreamingText] = useState('')

  // ============================================================================
  // REFS
  // ============================================================================

  // AbortController for canceling in-flight API requests.
  // This is crucial for cleanup on unmount or when user interrupts.
  // Without this, we could have orphaned requests still updating state after
  // the component unmounts, causing React warnings and potential bugs.
  const abortControllerRef = useRef(null)

  // Ref to hold the current status value.
  // This prevents stale closures in async callbacks — when an async function
  // captures 'status' from its closure, it might have an old value. The ref
  // always has the current value, which we keep in sync via useEffect.
  const statusRef = useRef(status)

  // Keep statusRef in sync with status state
  useEffect(() => {
    statusRef.current = status
  }, [status])

  // ============================================================================
  // VOICE INPUT HOOK
  // ============================================================================

  // Get voice input capabilities from useVoiceInput hook
  const {
    transcript,
    isListening,
    startListening,
    stopListening,
    supported,
    error,
    analyserRef,
  } = useVoiceInput()

  // ============================================================================
  // ACTIVATE FUNCTION (Toggle listening on/off)
  // ============================================================================

  const activate = useCallback(() => {
    // If already listening, stop (toggle off)
    if (status === 'listening') {
      stopListening()
      return
    }

    // If not idle, don't interrupt (user might be thinking/speaking)
    if (status !== 'idle') {
      return
    }

    // Start listening
    setStatus('listening')
    startListening()
  }, [status, startListening, stopListening])

  // ============================================================================
  // PROCESS USER INPUT (Claude API + TTS)
  // ============================================================================

  const processUserInput = useCallback(
    async (userText) => {
      // Create a new AbortController for this request
      // This allows us to cancel the request if needed (e.g., on unmount)
      const controller = new AbortController()
      abortControllerRef.current = controller

      try {
        // Build the conversation history with the new user message
        // We trim to the last 10 messages to manage context window size
        const newHistory = [...conversationHistory, { role: 'user', content: userText }]
        const trimmedHistory = newHistory.slice(-10)

        // Reset streaming text for the new response
        setStreamingText('')

        // Send the message to Claude with streaming enabled
        // The onChunk callback is called for each piece of text as it arrives
        const fullResponse = await sendMessage(
          userText,
          trimmedHistory,
          (chunk) => {
            // Update streaming text in real-time
            setStreamingText((prev) => prev + chunk)
          }
        )

        // Check if we were aborted during the API call
        if (controller.signal.aborted) {
          return
        }

        // Store the full response
        setLastAssistantMessage(fullResponse)

        // Clear streaming text now that we have the full response
        setStreamingText('')

        // Update conversation history with both user and assistant messages
        // Again, keep only the last 10 messages
        const updatedHistory = [
          ...conversationHistory,
          { role: 'user', content: userText },
          { role: 'assistant', content: fullResponse },
        ].slice(-10)
        setConversationHistory(updatedHistory)

        // Speak the response via ElevenLabs
        // Delay 'speaking' status until audio actually starts playing
        await speak(fullResponse, voiceId, {
          onStart: () => setStatus('speaking'),
        })

        // Check if we were aborted during speech
        if (controller.signal.aborted) {
          return
        }

        // Return to idle state
        setStatus('idle')
      } catch (error) {
        // If this was an abort error, just go back to idle silently
        if (error.name === 'AbortError') {
          setStatus('idle')
          return
        }

        // For other errors, log and show error message
        console.error('Error processing user input:', error)
        setLastAssistantMessage('Something went wrong. Please try again.')
        setStatus('idle')
      }
    },
    [conversationHistory, voiceId]
  )

  // ============================================================================
  // WATCH FOR TRANSCRIPT COMPLETION
  // ============================================================================

  // When the user finishes speaking (isListening goes false), process their input
  useEffect(() => {
    // Check conditions:
    // - User just stopped speaking (isListening is false)
    // - We're still in listening state (haven't moved on yet)
    if (!isListening && status === 'listening') {
      if (transcript) {
        // Store the user's message
        setLastUserMessage(transcript)

        // Move to thinking state
        setStatus('thinking')

        // Process the user's input
        processUserInput(transcript)
      } else if (error) {
        // Voice input failed with an error (e.g. network error after retries)
        // Return to idle so the user can see the error and try again
        setStatus('idle')
      }
    }
  }, [transcript, isListening, status, error, processUserInput])

  // ============================================================================
  // CLEANUP ON UNMOUNT
  // ============================================================================

  useEffect(() => {
    return () => {
      // Abort any in-flight requests when the component unmounts
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [])

  // ============================================================================
  // RETURN PUBLIC API
  // ============================================================================

  return {
    status,
    lastUserMessage,
    lastAssistantMessage,
    streamingText,
    activate,
    supported,
    error,
    analyserRef,
  }
}
