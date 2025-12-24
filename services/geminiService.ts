
import { GoogleGenAI } from "@google/genai";
import { Message } from '../types';

const DEEPAI_API_KEY = "5208c900-494c-4510-95c7-32aa86a1618e";

export const generateResponse = async (
  messages: Message[], 
  systemInstruction: string,
  modelName: string = 'gemini-3-flash-preview',
  useSearch: boolean = false
): Promise<{ text: string; links?: { uri: string; title: string }[] }> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const contents = messages.map(msg => ({
      role: msg.role === 'model' ? 'model' : 'user',
      parts: [{ text: msg.text }]
    }));

    const config: any = {
      systemInstruction: systemInstruction,
      temperature: 0.7,
      topP: 0.95,
      topK: 40,
      maxOutputTokens: 2048,
    };

    if (useSearch) {
      config.tools = [{ googleSearch: {} }];
    }

    const response = await ai.models.generateContent({
      model: modelName,
      contents: contents,
      config: config
    });

    if (!response.text) throw new Error("AI không trả về nội dung.");

    let links: { uri: string; title: string }[] | undefined;
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    
    if (useSearch && groundingChunks) {
      links = groundingChunks
        .filter((chunk: any) => chunk.web)
        .map((chunk: any) => ({
          uri: chunk.web.uri,
          title: chunk.web.title || "Nguồn tham khảo"
        }));
      links = links?.filter((link, index, self) => index === self.findIndex((t) => t.uri === link.uri));
    }

    return { text: response.text, links: links };
  } catch (error: any) {
    console.error("Gemini Critical Error:", error);
    throw error;
  }
};

export const generateImage = async (prompt: string): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const geminiRes = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: `High quality professional educational illustration for Vietnamese teachers: ${prompt}. Cinematic lighting, detailed, clear subjects.` }],
      },
      config: { imageConfig: { aspectRatio: "1:1" } }
    });

    for (const part of geminiRes.candidates[0].content.parts) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }

    // Fallback to DeepAI
    const formData = new FormData();
    formData.append('text', prompt);
    const response = await fetch('https://api.deepai.org/api/text2img', {
      method: 'POST',
      headers: { 'api-key': DEEPAI_API_KEY },
      body: formData
    });
    const data = await response.json();
    return data.output_url || "";
  } catch (e) {
    console.error("Image Gen Error:", e);
    throw e;
  }
};

export const generateVideo = async (prompt: string): Promise<string> => {
  try {
    const formData = new FormData();
    formData.append('text', prompt);
    const response = await fetch('https://api.deepai.org/api/text2video', {
      method: 'POST',
      headers: { 'api-key': DEEPAI_API_KEY },
      body: formData
    });
    const data = await response.json();
    return data.output_url || "";
  } catch (e) {
    console.error("Video Gen Error:", e);
    return "";
  }
};
