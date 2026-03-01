// claude.js — Handles communication with the Anthropic Claude API.
// Sends user messages with conversation history and streams responses back.
// Uses direct fetch with streaming (not the SDK, which has CORS issues in browser).

import ASSISTANT_CONFIG from '../config.js'

/**
 * Builds the system prompt from config.js settings.
 * This combines persona, role, knowledge, and instructions into a single prompt.
 * This is what tells Claude how to behave as your assistant.
 */
export function buildSystemPrompt() {
  return `${ASSISTANT_CONFIG.persona}

Your role: ${ASSISTANT_CONFIG.role}

Your expertise: ${ASSISTANT_CONFIG.knowledge}

Instructions: ${ASSISTANT_CONFIG.instructions}`
}

/**
 * Sends a message to Claude and streams the response back.
 *
 * @param {string} userMessage - The user's spoken text (from speech recognition)
 * @param {Array} conversationHistory - Array of {role, content} objects (last 10 messages)
 * @param {Function} onChunk - Callback function called with each streamed text piece
 * @returns {Promise<string>} - The complete response text after streaming finishes
 */
export async function sendMessage(userMessage, conversationHistory, onChunk) {
  // Get the API key from environment variables.
  // This is set in your .env file as VITE_ANTHROPIC_API_KEY.
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY

  if (!apiKey) {
    throw new Error('Anthropic API key not found. Add VITE_ANTHROPIC_API_KEY to your .env file.')
  }

  // Build the messages array.
  // Start with conversation history (last 10 messages), then add the new user message.
  const messages = [
    ...conversationHistory,
    { role: 'user', content: userMessage }
  ]

  // Build the request body.
  // We use stream: true to get incremental responses (better UX for voice).
  const requestBody = {
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 300,
    stream: true,
    system: buildSystemPrompt(),
    messages: messages
  }

  // Call the Anthropic API via the Vite dev server proxy.
  // The proxy routes /api/anthropic to https://api.anthropic.com to avoid CORS.
  const response = await fetch('/api/anthropic/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      // This header is required even with the proxy because the API checks for it.
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify(requestBody)
  })

  // Check if the request was successful.
  if (!response.ok) {
    const errorBody = await response.text()
    let errorMessage = `API request failed with status ${response.status}`
    try {
      const errorJson = JSON.parse(errorBody)
      if (errorJson.error?.message) {
        errorMessage = errorJson.error.message
      }
    } catch {
      // If we can't parse the error as JSON, use the status message
    }
    throw new Error(errorMessage)
  }

  // Read the response body as a stream.
  // The Anthropic API returns Server-Sent Events (SSE) format.
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let fullResponse = ''
  let buffer = ''

  // Read the stream chunk by chunk.
  while (true) {
    const { done, value } = await reader.read()

    if (done) {
      break
    }

    // Decode the chunk and add it to our buffer.
    buffer += decoder.decode(value, { stream: true })

    // Process complete lines from the buffer.
    // SSE events are separated by newlines.
    const lines = buffer.split('\n')

    // Keep the last incomplete line in the buffer.
    buffer = lines.pop() || ''

    // Process each complete line.
    for (const line of lines) {
      // SSE data lines start with "data: "
      if (line.startsWith('data: ')) {
        const data = line.slice(6) // Remove "data: " prefix

        // Skip special events like [DONE]
        if (data === '[DONE]') {
          continue
        }

        try {
          const event = JSON.parse(data)

          // Look for content_block_delta events with text.
          // This is where the actual response text comes through.
          if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta') {
            const textChunk = event.delta.text
            fullResponse += textChunk

            // Call the onChunk callback to stream text to the UI.
            if (onChunk) {
              onChunk(textChunk)
            }
          }
        } catch (parseError) {
          // If a line isn't valid JSON, skip it (could be an event type line).
          console.warn('Failed to parse SSE event:', data)
        }
      }
    }
  }

  return fullResponse
}
