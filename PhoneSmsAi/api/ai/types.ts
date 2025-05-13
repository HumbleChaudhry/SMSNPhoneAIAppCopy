import { toolHandlers } from '../mcp/server';

// Define the type here to avoid needing an external file
export interface CompanyKnowledge {
  about?: string;
  services?: string[];
  policies?: string;
  faqs?: Array<{ question: string; answer: string }>;
  tone?: string;
  customInstructions?: string;
  company?: any;
}

export interface CompanyContext {
  companySettings: any;
  services: Array<{
    name: string;
    description: string;
    duration: number;
    price: number;
  }>;
  availability: {
    existingMeetings: Array<{
      date: string;
      time: string;
      service: string;
      duration: number;
    }>;
    unavailableDates: string[];
    businessHours: {
      [key: string]: {
        open: string;
        close: string;
        is_closed: boolean;
      };
    };
  };
  relevantKnowledge?: any[];
}

export interface AIResponse {
  response: string;
  intent?: 'scheduling' | 'needs_human' | 'auto';
  messageType?: 'normal' | 'error';
  newTone?: string;
}

export interface MessageHistoryItem {
  direction: 'inbound' | 'outbound';
  body: string;
  timestamp?: string;
}

export interface McpContent {
  type: "text" | "image" | "resource";
  text?: string;
  data?: string;
  mimeType?: string;
  resource?: {
    text: string;
    uri: string;
    mimeType?: string;
  };
}

export interface McpResponse {
  content: McpContent[];
  isError?: boolean;
}

export interface MeetingType {
  id: string;
  name: string;
  duration: number;
  company_id: string;
  description?: string;
  color?: string;
  is_default?: boolean;
  requires_approval?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface McpResources {
  getMeetingTypes: {
    handler: (params: { companyId: string }) => Promise<MeetingType[]>;
  };
  checkAvailability: {
    handler: (params: { companyId: string; meetingTime: string; duration?: number }) => Promise<{ available: boolean }>;
  };
  createMeeting: {
    handler: (params: {
      companyId: string;
      clientId: string;
      meetingTypeId: string;
      meetingTime: string;
      title: string;
      duration?: number;
      isVirtual?: boolean;
      notes?: string;
    }) => Promise<any>;
  };
}

export interface CheckAvailabilityParams {
  companyId: string;
  meetingTime: string;
  duration?: number;
}

export interface CreateMeetingParams {
  companyId: string;
  clientId: string;
  meetingTypeId: string;
  meetingTime: string;
  title: string;
  duration?: number;
  isVirtual?: boolean;
  notes?: string;
}

export type ToolParameters = {
  checkAvailability: CheckAvailabilityParams;
  createMeeting: CreateMeetingParams;
};

export interface ParsedAIResponse {
  tool?: keyof typeof toolHandlers;
  parameters?: any;
  message?: string;
  needsHuman?: boolean;
  skipResponse?: boolean;
  tool_code?: string;
  tool_parameters?: any;
}

export interface AlternativeTime {
  formattedTime: string;
  formattedDate?: string;
  meetingTime?: string;
}

export interface GenerateContentPrompt {
  text: string;
}

export interface AIChatResponse {
  response: string;
  intent: string;
  messageType: string;
  newTone: string;
}

export interface CancelMeetingParams {
  companyId: string;
  meetingId: string;
  notes?: string;
}

export interface EditMeetingParams {
  companyId: string;
  meetingId: string;
  meetingTime?: string;
  duration?: number;
  title?: string;
  status?: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  notes?: string;
  isVirtual?: boolean;
  meetingTypeId?: string;
}

export interface GetClientMeetingsParams {
  companyId: string;
  clientId: string;
}

export interface GetMeetingTypesParams {
  companyId: string;
}

export interface CreateClientParams {
  companyId: string;
  name: string;
  phone: string;
  email?: string;
  notes?: string;
} 