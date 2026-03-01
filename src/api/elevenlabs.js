// elevenlabs.js — Handles text-to-speech via the ElevenLabs API.
// Converts Claude's text responses to spoken audio.
// Falls back to browser SpeechSynthesis if ElevenLabs fails.

/**
 * speak(text)
 *
 * Converts text to speech using the ElevenLabs API with a graceful fallback
 * to the browser's built-in SpeechSynthesis API if ElevenLabs fails.
 *
 * ElevenLabs provides high-quality, multilingual voice synthesis with natural
 * intonation and emotion. The API supports CORS from browsers, so we can call
 * it directly without a proxy server.
 *
 * To use ElevenLabs:
 * 1. Get an API key from https://elevenlabs.io/
 * 2. Choose a voice ID from the ElevenLabs Voice Library
 * 3. Add both to your .env file (see .env.example)
 *
 * @param {string} text - The text to convert to speech
 * @returns {Promise<void>} - Resolves when audio finishes playing
 */
export async function speak(text, overrideVoiceId, { onStart } = {}) {
  try {
    // Get ElevenLabs credentials from environment variables
    const apiKey = import.meta.env.VITE_ELEVENLABS_API_KEY
    const voiceId = overrideVoiceId || import.meta.env.VITE_ELEVENLABS_VOICE_ID

    // If credentials are missing, use the fallback immediately
    if (!apiKey || !voiceId) {
      console.warn(
        'ElevenLabs credentials missing. Falling back to browser SpeechSynthesis.'
      )
      return await speakWithBrowserFallback(text, onStart)
    }

    // Call the ElevenLabs API
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': apiKey,
        },
        body: JSON.stringify({
          text: text,
          model_id: 'eleven_multilingual_v2', // High-quality multilingual model
          voice_settings: {
            stability: 0.5, // Balance between consistency and variability
            similarity_boost: 0.75, // How closely to match the voice characteristics
          },
        }),
      }
    )

    // If the API call failed, use the fallback
    if (!response.ok) {
      console.warn(
        `ElevenLabs API error: ${response.status}. Falling back to browser SpeechSynthesis.`
      )
      return await speakWithBrowserFallback(text, onStart)
    }

    // Convert the response to an audio blob
    const audioBlob = await response.blob()

    // Create an object URL for the audio blob
    const audioUrl = URL.createObjectURL(audioBlob)

    // Create an Audio element and play it
    const audio = new Audio(audioUrl)

    // Return a promise that resolves when the audio finishes playing
    return new Promise((resolve, reject) => {
      audio.onended = () => {
        // Clean up the object URL to free memory
        URL.revokeObjectURL(audioUrl)
        resolve()
      }

      audio.onerror = (err) => {
        // Clean up the object URL even on error
        URL.revokeObjectURL(audioUrl)
        console.error('Audio playback error:', err)
        reject(err)
      }

      // Start playing the audio
      audio.play().then(() => {
        if (onStart) onStart()
      }).catch((err) => {
        // Handle autoplay restrictions
        console.error('Failed to play audio:', err)
        URL.revokeObjectURL(audioUrl)
        reject(err)
      })
    })
  } catch (error) {
    // If anything goes wrong with ElevenLabs, fall back to browser TTS
    console.warn('ElevenLabs error:', error)
    return await speakWithBrowserFallback(text, onStart)
  }
}

/**
 * speakWithBrowserFallback(text)
 *
 * Uses the browser's built-in SpeechSynthesis API as a fallback.
 * This is available in all modern browsers but has lower voice quality
 * and less natural intonation than ElevenLabs.
 *
 * The voice is set to Dutch (nl-NL) to match the speech recognition language.
 *
 * @param {string} text - The text to convert to speech
 * @returns {Promise<void>} - Resolves when speech finishes
 */
export async function speakWithBrowserFallback(text, onStart) {
  try {
    // Check if SpeechSynthesis is available
    if (!window.speechSynthesis) {
      console.error('SpeechSynthesis not available in this browser')
      return // Fail silently - don't crash the app
    }

    // Create a speech synthesis utterance
    const utterance = new SpeechSynthesisUtterance(text)

    // Set the language to English (matching the speech recognition)
    utterance.lang = 'en-US'

    // Try to find an English voice from available voices
    const voices = window.speechSynthesis.getVoices()
    const englishVoice = voices.find((voice) =>
      voice.lang.startsWith('en')
    )

    // Use the English voice if found, otherwise use the default
    if (englishVoice) {
      utterance.voice = englishVoice
    }

    // Return a promise that resolves when speech ends
    return new Promise((resolve) => {
      utterance.onend = () => {
        resolve()
      }

      utterance.onerror = (err) => {
        console.error('SpeechSynthesis error:', err)
        resolve() // Resolve anyway - don't crash the app
      }

      // Speak the text
      if (onStart) onStart()
      window.speechSynthesis.speak(utterance)
    })
  } catch (error) {
    // If even the fallback fails, log and resolve
    console.error('Browser TTS fallback error:', error)
    return Promise.resolve()
  }
}
