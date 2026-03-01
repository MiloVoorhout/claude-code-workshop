// config.js — The heart of your ORION assistant.
//
// This is THE file you customize to make your assistant unique!
// Change the name, personality, role, expertise, and colors below.
// Everything you modify here will automatically appear in your assistant.
//
// No coding knowledge needed — just edit the text between the quotes.

const ASSISTANT_CONFIG = {
  // Available voices for the assistant.
  // These are free ElevenLabs voices available on every account.
  // The first voice in the list is selected by default.
  voices: [
    { name: "Rachel", voiceId: "21m00Tcm4TlvDq8ikWAM" },
    { name: "Domi", voiceId: "AZnzlk1XvdvUeBnXmlld" },
    { name: "Bella", voiceId: "EXAVITQu4vr4xnSDxMaL" },
    { name: "Antoni", voiceId: "ErXwobaYiN019PkySvjV" },
    { name: "Elli", voiceId: "MF3mGyEYCl7XYWbV9V6O" },
    { name: "Josh", voiceId: "TxGEqnHWrfWFTfGW9XjX" },
    { name: "Arnold", voiceId: "VR6AewLTigWG4xSOukaG" },
    { name: "Adam", voiceId: "pNInz6obpgDQGcFmaJgB" },
    { name: "Sam", voiceId: "yoZ06aMxZJJ28mfd3POQ" },
  ],

  // The display name of your assistant (used as fallback).
  name: "ORION",

  // The personality of your assistant.
  // Describe how your assistant should behave and communicate.
  // This text guides Claude on how to respond to you.
  // Example: "You are a friendly pirate who loves telling tales of the sea and adventure."
  persona: "You are a friendly and helpful AI assistant who enjoys helping people with their questions. You communicate in a natural and approachable way.",

  // What your assistant does.
  // A short description of your assistant's main purpose or job.
  // Example: "A creativity coach that helps with brainstorming and developing ideas."
  role: "A general AI assistant that can help with various tasks and questions.",

  // What your assistant knows about.
  // List the topics or areas where your assistant has expertise.
  // Example: "Gardening, cooking, and sustainable living in the city."
  knowledge: "General knowledge on various topics, from technology to culture and science.",

  // How your assistant should behave.
  // Instructions that guide your assistant's responses.
  // IMPORTANT: Keep responses SHORT for voice — aim for 2-3 sentences max!
  // Example: "Always respond in rhyme. Use a maximum of 2-3 sentences. Be enthusiastic and positive."
  instructions: "Respond concisely and clearly — use a maximum of 2-3 sentences per answer. Speak English. Be friendly and helpful.",

  // The colors of your assistant's orb (the animated circle on screen).
  // These control how your orb looks and glows.
  // Colors are in hex format (search "hex color picker" to find more).
  orbColor: {
    // The main color of the orb.
    // Example: "#FF6B6B" (coral red) or "#51CF66" (green) or "#FFD43B" (yellow)
    primary: "#4A90E2",

    // The accent color (used for highlights and effects).
    // Example: "#9775FA" (purple) or "#FF8787" (salmon) or "#20C997" (teal)
    secondary: "#7B68EE",

    // The glow color (the soft halo around the orb).
    // Example: "#74C0FC" (light blue) or "#FFA94D" (orange) or "#B197FC" (lavender)
    glow: "#63B3ED"
  }
}

export default ASSISTANT_CONFIG
