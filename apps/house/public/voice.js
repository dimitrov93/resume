// Hands the sound of the microphone over to the page (src/lib/useVoice.ts).
registerProcessor(
  'voice',
  class extends AudioWorkletProcessor {
    process([[channel]]) {
      if (channel) this.port.postMessage(channel.slice())
      return true
    }
  },
)
