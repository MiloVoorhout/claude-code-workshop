// speechToText.js — Handles speech-to-text via the ElevenLabs API.
// Converts recorded audio blobs to text using ElevenLabs Scribe.
// Uses the same API key as the TTS module (VITE_ELEVENLABS_API_KEY).

/**
 * transcribe(audioBlob)
 *
 * Sends an audio blob to the ElevenLabs Speech-to-Text API and returns
 * the transcript text. Uses the Scribe v1 model which is fast and
 * well-suited for short voice commands.
 *
 * @param {Blob} audioBlob - The recorded audio blob to transcribe
 * @returns {Promise<string>} - The transcribed text
 */
export async function transcribe(audioBlob) {
  const apiKey = import.meta.env.VITE_ELEVENLABS_API_KEY

  if (!apiKey) {
    throw new Error(
      'VITE_ELEVENLABS_API_KEY ontbreekt. Voeg deze toe aan je .env bestand.'
    )
  }

  const formData = new FormData()
  formData.append('file', audioBlob, 'recording.webm')
  formData.append('model_id', 'scribe_v1')
  formData.append('language_code', 'en')

  const response = await fetch(
    'https://api.elevenlabs.io/v1/speech-to-text',
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
      },
      body: formData,
    }
  )

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error')
    throw new Error(
      `ElevenLabs STT fout (${response.status}): ${errorText}`
    )
  }

  const data = await response.json()
  return data.text || ''
}
