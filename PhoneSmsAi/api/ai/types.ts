export interface AIResponse {
  response: string;
  newTone?: string;
}

export interface MessageContext {
  messageHistory?: Array<{
    direction: 'inbound' | 'outbound';
    body: string;
  }>;
  companyKnowledge: {
    services: string[];
    tone: string;
  };
  schedulingError?: string;
  requestedService?: string;
  clientTone?: string;
} 