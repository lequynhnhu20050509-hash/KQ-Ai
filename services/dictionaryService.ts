
import { GoogleGenAI, Type } from "@google/genai";
import { DictionaryDefinition } from '../types';

export const getOxfordDefinition = async (word: string): Promise<DictionaryDefinition> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: { 
      role: 'user', 
      parts: [{ text: `Act as an Oxford English Dictionary scholar. Provide a highly accurate definition for the word: "${word}". Include phonetic IPA, part of speech, a clear English definition, and an academic example sentence. Additionally, provide a concise Vietnamese translation (Nghĩa tiếng Việt).` }] 
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING },
          phonetic: { type: Type.STRING },
          partOfSpeech: { type: Type.STRING },
          definition: { type: Type.STRING },
          example: { type: Type.STRING },
          vietnamese: { type: Type.STRING },
          synonyms: { 
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["word", "phonetic", "partOfSpeech", "definition", "example", "vietnamese", "synonyms"]
      }
    }
  });

  return JSON.parse(response.text);
};
