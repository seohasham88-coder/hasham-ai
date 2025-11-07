export enum Role {
  USER = 'user',
  MODEL = 'model',
}

export interface ChatMessage {
  role: Role;
  text: string;
  image?: string; // base64 data URI
  groundingMetadata?: any; // To store search grounding results
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
}