# ORION — AI Voice Assistant Workshop

A voice-powered AI assistant with an animated orb interface. Speak to the orb, it responds using Claude for intelligence and ElevenLabs for speech. Built as a workshop starter — simple code, easy to customize with Claude Code.

## API Keys Needed

| Key | Where to get it |
|-----|----------------|
| Anthropic API Key | https://console.anthropic.com/ |
| ElevenLabs API Key | https://elevenlabs.io/ |

## Setup

```bash
npm install
cp .env.example .env   # then fill in your API keys
npm run dev             # open in Chrome (required for voice input)
```

## Customize

Edit `src/config.js` to change your assistant's name, personality, voice, and orb colors.
