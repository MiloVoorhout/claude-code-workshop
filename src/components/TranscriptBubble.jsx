// TranscriptBubble.jsx — Displays the last conversation exchange.
// Shows the user's spoken message and the assistant's reply
// in subtle text below the orb. Supports real-time streaming text during thinking.
//
// The orb is the star — this component provides supporting context
// without drawing attention away from the main interaction.

export default function TranscriptBubble({
  userMessage,
  assistantMessage,
  assistantName,
  streamingText,
  status
}) {
  // If no conversation has happened yet, don't render anything
  if (!userMessage && !assistantMessage) {
    return null
  }

  // During thinking state, show streaming text with a pulsing indicator
  const isThinking = status === 'thinking' && streamingText

  return (
    <div className="max-w-md w-full space-y-2">
      {/* User's message */}
      {userMessage && (
        <div className="bg-white/5 rounded-lg p-3">
          <p className="text-xs text-white/40 mb-1">Jij:</p>
          <p className="text-sm text-white/70">{userMessage}</p>
        </div>
      )}

      {/* Assistant's message or streaming text */}
      {isThinking ? (
        // Show streaming text during thinking state with a subtle pulsing indicator
        <div className="bg-white/5 rounded-lg p-3">
          <p className="text-xs text-white/40 mb-1 flex items-center gap-2">
            {assistantName}:
            <span className="animate-pulse">●</span>
          </p>
          <p className="text-sm text-white/60 italic">{streamingText}</p>
        </div>
      ) : (
        // Show the final assistant message
        assistantMessage && (
          <div className="bg-white/5 rounded-lg p-3">
            <p className="text-xs text-white/40 mb-1">{assistantName}:</p>
            <p className="text-sm text-white/70">{assistantMessage}</p>
          </div>
        )
      )}
    </div>
  )
}
