
import { GoogleGenAI, Modality } from "@google/genai";

export const TTS_VOICES = [
  { id: 'Kore', name: 'Nữ - Truyền cảm (Bắc)', desc: 'Giọng nữ nhẹ nhàng, phù hợp kể chuyện' },
  { id: 'Puck', name: 'Nam - Năng động (Nam)', desc: 'Giọng nam trẻ trung, hiện đại' },
  { id: 'Charon', name: 'Nam - Trầm ấm', desc: 'Giọng nam chững chạc, tin cậy' },
  { id: 'Zephyr', name: 'Nữ - Trong sáng', desc: 'Giọng nữ trẻ, rõ ràng' },
  { id: 'Fenrir', name: 'Nam - Mạnh mẽ', desc: 'Giọng nam nội lực' }
];

function decodeBase64(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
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

let currentSource: AudioBufferSourceNode | null = null;
let audioCtx: AudioContext | null = null;

export const speakText = async (text: string, voiceName: string = 'Kore'): Promise<void> => {
  try {
    if (currentSource) {
      currentSource.stop();
      currentSource = null;
    }

    if (!audioCtx) {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Đọc văn bản sau với phong thái sư phạm chuyên nghiệp: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("Không nhận được dữ liệu âm thanh.");

    const audioBuffer = await decodeAudioData(
      decodeBase64(base64Audio),
      audioCtx,
      24000,
      1,
    );

    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioCtx.destination);
    source.start();
    currentSource = source;

    source.onended = () => {
      if (currentSource === source) currentSource = null;
    };
  } catch (error) {
    console.error("TTS Error:", error);
    alert("Không thể phát giọng nói lúc này.");
  }
};

export const stopSpeech = () => {
  if (currentSource) {
    currentSource.stop();
    currentSource = null;
  }
};
