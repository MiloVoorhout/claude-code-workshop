// SettingsPanel.jsx — Read-only settings overlay showing current config values.
// Opened via the gear icon (⚙) in the bottom-right corner.
// Displays assistant name, persona, role, knowledge, instructions, and orb colors
// so workshop participants can see what's configured without editing config.js.

import { useState } from 'react'
import ASSISTANT_CONFIG from '../config.js'

export default function SettingsPanel() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      {/* Gear icon button — fixed bottom-right */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 text-white/30 hover:text-white/60 transition-colors text-2xl z-50"
        aria-label="Open settings"
      >
        ⚙
      </button>

      {/* Settings overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />

          {/* Panel */}
          <div className="relative bg-[#12121a] border border-white/10 rounded-xl p-6 max-w-md w-full mx-4 max-h-[80vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-white/80 text-lg font-light tracking-wide">Settings</h2>
              <button
                onClick={() => setIsOpen(false)}
                className="text-white/40 hover:text-white/70 transition-colors text-xl"
                aria-label="Close settings"
              >
                ✕
              </button>
            </div>

            {/* Config values — read-only */}
            <div className="space-y-4">
              <ConfigField label="Name" value={ASSISTANT_CONFIG.name} />
              <ConfigField label="Persona" value={ASSISTANT_CONFIG.persona} />
              <ConfigField label="Role" value={ASSISTANT_CONFIG.role} />
              <ConfigField label="Knowledge" value={ASSISTANT_CONFIG.knowledge} />
              <ConfigField label="Instructions" value={ASSISTANT_CONFIG.instructions} />

              {/* Orb colors with color swatches */}
              <div>
                <p className="text-xs text-white/40 mb-2">Orb Colors</p>
                <div className="space-y-2">
                  <ColorField label="Primary" value={ASSISTANT_CONFIG.orbColor.primary} />
                  <ColorField label="Secondary" value={ASSISTANT_CONFIG.orbColor.secondary} />
                  <ColorField label="Glow" value={ASSISTANT_CONFIG.orbColor.glow} />
                </div>
              </div>
            </div>

            {/* Footer hint */}
            <p className="text-xs text-white/20 mt-6 text-center">
              Edit src/config.js to change these values
            </p>
          </div>
        </div>
      )}
    </>
  )
}

// Displays a single config field with label and value
function ConfigField({ label, value }) {
  return (
    <div>
      <p className="text-xs text-white/40 mb-1">{label}</p>
      <p className="text-sm text-white/70 bg-white/5 rounded-lg p-2">{value}</p>
    </div>
  )
}

// Displays a color field with a swatch preview
function ColorField({ label, value }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="w-4 h-4 rounded-full border border-white/20 flex-shrink-0"
        style={{ backgroundColor: value }}
      />
      <span className="text-xs text-white/40 w-16">{label}</span>
      <span className="text-xs text-white/60 font-mono">{value}</span>
    </div>
  )
}
