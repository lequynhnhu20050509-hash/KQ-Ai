
export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  type?: 'text' | 'image' | 'flashcard' | 'graph' | 'map' | 'anatomy' | 'mindmap' | 'math' | 'pptx';
  groundingLinks?: { uri: string; title: string }[];
  imageData?: string; 
}

export interface UserSession {
  email: string;
  token: string;
  avatar?: string;
  name?: string;
  role: 'admin' | 'user' | 'guest';
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  timestamp: number;
  personaId: string;
}

export interface LibraryItem {
  id: string;
  name: string;
  type: 'image' | 'doc' | 'exam' | 'lesson' | 'definition' | 'mindmap';
  data: string;
  timestamp: number;
}

export interface AccountSchema {
  email: string;
  password: string; 
  name: string;
  gender?: string;
  age?: number;
  avatar: string;
  joined: number;
  role: 'admin' | 'user' | 'guest';
  isLocked: boolean;
  visits: number;
  warningCount: number;
  lastActive?: number;
  ip?: string;
}

export interface Persona {
  id: string;
  name: string;
  icon: string;
  description: string;
  systemInstruction: string;
}

export interface NewsItem {
  title: string;
  summary: string;
  source: string;
  category: string;
  time: string;
  imageUrl?: string;
}

export interface CommunityMessage {
  id: string;
  userEmail: string;
  userName: string;
  userAvatar: string;
  text: string;
  timestamp: number;
}

export interface SystemLog {
  id: string;
  email: string;
  action: string;
  details: string;
  timestamp: number;
  type: 'info' | 'warning' | 'error' | 'success';
}

export interface SystemConfig {
  maintenance: boolean;
  announcement?: {
    text: string;
    level: 'green' | 'yellow' | 'red';
  };
}

export interface DictionaryDefinition {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  definition: string;
  example: string;
  vietnamese: string;
  synonyms: string[];
}

export interface WeatherData {
  city: string;
  temp: number;
  description: string;
  humidity: number;
  windSpeed: number;
  icon: string;
  feelsLike: number;
}
