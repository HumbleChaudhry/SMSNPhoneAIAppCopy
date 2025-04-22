import { Message } from '../../../src/stores/MessageStore';

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export interface ChatTheme {
  headerBackground?: string;
  bubbleOutgoing?: string;
  bubbleIncoming?: string;
  textOutgoing?: string;
  textIncoming?: string;
  background?: string;
}

export interface ChatMessage extends Message {
  scrollToEnd?: () => void;
}

export interface ColorPreset {
  id: string;
  color: string;
}

export interface ColorPresets {
  [key: string]: ColorPreset[];
  headerBackground?: ColorPreset[];
  bubbleOutgoing?: ColorPreset[];
  bubbleIncoming?: ColorPreset[];
  textOutgoing?: ColorPreset[];
  textIncoming?: ColorPreset[];
  background?: ColorPreset[];
}

export interface Attachment {
  id: string;
  type: 'image' | 'file';
  url: string;
  filename: string;
  created_at: string;
}

export type ApiError = {
  message: string;
  code?: string;
};

export interface ClientPreferences {
  muted?: boolean;
  [key: string]: any;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  status: string;
  company_id: string;
  created_at: string;
  last_read_at?: string;
  chat_theme?: Partial<ChatTheme>;
  preferences?: {
    muted?: boolean;
    [key: string]: any;
  };
}

export default {}; 