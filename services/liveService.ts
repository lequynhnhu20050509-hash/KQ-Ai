
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';

let nextStartTime = 0;
let inputAudioContext: AudioContext | null = null;
let outputAudioContext: AudioContext | null = null;
let audioStream: MediaStream | null = null;
let activeSources = new Set<AudioBufferSourceNode>();
let sessionInstance: any = null;

let currentInputTranscription = '';
let currentOutputTranscription = '';

function decode(base64: string) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function encode(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function createBlob(data: Float32Array): Blob {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number = 1
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const startLiveSession = async (
  onAiSpeaking: (isSpeaking: boolean) => void,
  onError: (msg: string) => void,
  onTranscript: (item: {role: string, text: string, isFinal?: boolean}) => void
) => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    
    audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });

    const sessionPromise = ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction: "Bạn là trợ lý KQ-Ai Live. Hãy trò chuyện trực tiếp với thầy cô bằng giọng nói thân thiện, chuẩn mực giáo dục Việt Nam. Trả lời súc tích, tự nhiên như người thật. Luôn xưng em và gọi thầy/cô."
      },
      callbacks: {
        onopen: () => {
          const source = inputAudioContext!.createMediaStreamSource(audioStream!);
          const scriptProcessor = inputAudioContext!.createScriptProcessor(4096, 1, 1);
          
          scriptProcessor.onaudioprocess = (e) => {
            const inputData = e.inputBuffer.getChannelData(0);
            sessionPromise.then(session => {
              session.sendRealtimeInput({ media: createBlob(inputData) });
            });
          };
          
          source.connect(scriptProcessor);
          scriptProcessor.connect(inputAudioContext!.destination);
        },
        onmessage: async (message: LiveServerMessage) => {
          // Process Model Audio
          const audioBase64 = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
          if (audioBase64) {
            onAiSpeaking(true);
            nextStartTime = Math.max(nextStartTime, outputAudioContext!.currentTime);
            const buffer = await decodeAudioData(decode(audioBase64), outputAudioContext!, 24000);
            const source = outputAudioContext!.createBufferSource();
            source.buffer = buffer;
            source.connect(outputAudioContext!.destination);
            source.onended = () => {
              activeSources.delete(source);
              if (activeSources.size === 0) onAiSpeaking(false);
            };
            source.start(nextStartTime);
            nextStartTime += buffer.duration;
            activeSources.add(source);
          }

          // Handle Transcriptions logic from guidelines
          if (message.serverContent?.inputTranscription) {
            currentInputTranscription += message.serverContent.inputTranscription.text;
            onTranscript({ role: 'user', text: currentInputTranscription });
          }
          if (message.serverContent?.outputTranscription) {
            currentOutputTranscription += message.serverContent.outputTranscription.text;
            onTranscript({ role: 'model', text: currentOutputTranscription });
          }

          if (message.serverContent?.turnComplete) {
            onTranscript({ role: 'user', text: currentInputTranscription, isFinal: true });
            onTranscript({ role: 'model', text: currentOutputTranscription, isFinal: true });
            currentInputTranscription = '';
            currentOutputTranscription = '';
          }

          if (message.serverContent?.interrupted) {
            activeSources.forEach(s => s.stop());
            activeSources.clear();
            nextStartTime = 0;
            onAiSpeaking(false);
            currentOutputTranscription = '[Bị ngắt quãng]';
            onTranscript({ role: 'model', text: currentOutputTranscription, isFinal: true });
            currentOutputTranscription = '';
          }
        },
        onerror: (e) => {
          console.error("Live Mode Error:", e);
          onError("Lỗi kết nối Live Mode. Thầy Cô vui lòng kiểm tra lại mic.");
        },
        onclose: () => {
          console.log("Live session closed");
        },
      }
    });

    sessionInstance = await sessionPromise;
    return sessionInstance;

  } catch (err) {
    console.error(err);
    onError("Không thể truy cập Microphone.");
    return null;
  }
};

export const stopLiveSession = () => {
  if (sessionInstance) sessionInstance.close();
  sessionInstance = null;
  if (audioStream) audioStream.getTracks().forEach(t => t.stop());
  audioStream = null;
  activeSources.forEach(s => s.stop());
  activeSources.clear();
  if (inputAudioContext) inputAudioContext.close();
  inputAudioContext = null;
  if (outputAudioContext) outputAudioContext.close();
  outputAudioContext = null;
  nextStartTime = 0;
  currentInputTranscription = '';
  currentOutputTranscription = '';
};
