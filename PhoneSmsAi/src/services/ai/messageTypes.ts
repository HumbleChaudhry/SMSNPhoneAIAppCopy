import { CompanyKnowledge as DBCompanyKnowledge } from '../../models';

export enum MessageType {
  FOLLOW_UP = 'follow_up',
  SCHEDULING = 'scheduling',
  SERVICE_REMINDER = 'service_reminder',
  GENERAL_INQUIRY = 'general_inquiry',
  WASH_REMINDER = 'wash_reminder',
  APPOINTMENT_CONFIRMATION = 'appointment_confirmation'
}

export interface MessageContext {
  clientId: string | null;
  clientName: string;
  companyId: string;
  companyKnowledge?: CompanyKnowledge;
  messageHistory?: MessageHistoryItem[];
  timeOfDay?: string;
  lastMessage?: string | null;
  clientTone?: string;
  fromCountry: string;
  fromCity: string;
  fromNumber?: string;
  toNumber?: string;
  companyName?: string;
  companyPhone?: string;
  companyEmail?: string;
  companyAddress?: string;
  businessHours?: string;
  serviceAreas?: any[];
  previousInteractions?: string[];
  lastService?: Date;
  preferredTime?: string;
  daysSinceLastWash?: number;
  carDetails?: {
    make?: string;
    model?: string;
    color?: string;
  };
  last_run?: Date;
  /** Optional function to send an interim message to the client while continuing to execute tools */
  sendInterimMessage?: (response: any) => Promise<void>;
}

interface MessageHistoryItem {
  direction: 'inbound' | 'outbound';
  body: string;
  timestamp?: string;
}

interface CompanyKnowledge {
  about: string;
  services: string[];
  faqs: Array<{
    question: string;
    answer: string;
  }>;
  policies: string;
  tone: string;
  customInstructions?: string;
  relevantChunks?: string[];
}

export const PROMPT_TEMPLATES = {
  [MessageType.FOLLOW_UP]: (context: MessageContext) => `
Generate a friendly follow-up message for ${context.clientName} about car detailing services.
The message should be casual and not pushy. Last service was on ${context.lastService?.toLocaleDateString()}.
Make it sound personal and reference their specific car if available.
`,
  [MessageType.SCHEDULING]: (context: MessageContext) => `
You are a helpful car detailing assistant. The customer has expressed interest in scheduling.
Previous messages: ${context.previousInteractions?.join('\n')}
${context.preferredTime ? `They mentioned preferring: ${context.preferredTime}` : ''}
Generate a response that helps schedule their appointment.
Be friendly and professional. If they haven't specified a time, ask for their preferred time.
`,
  [MessageType.SERVICE_REMINDER]: (context: MessageContext) => `
Generate a friendly reminder message for ${context.clientName} about car detailing services.
The message should be casual and not pushy. Last service was on ${context.lastService?.toLocaleDateString()}.
Make it sound personal and reference their specific car if available.
`,
  [MessageType.GENERAL_INQUIRY]: (context: MessageContext) => `
Generate a friendly response to a general inquiry from ${context.clientName}.
The message should be casual and not pushy.
`,
  [MessageType.WASH_REMINDER]: (context: MessageContext) => `Create a short car wash reminder SMS:

Context:
- Customer name: ${context.clientName}
- Days since last wash: ${context.daysSinceLastWash}
- Time of day: ${context.timeOfDay}
- Special offer: 10% off today

Requirements:
1. Must be under 120 characters (VERY IMPORTANT - keep it short!)
2. Must use the exact name "${context.clientName}" (no placeholders!)
3. Must mention "10% off"
4. Must include exactly 2 emojis (car, sparkles, water, etc)
5. Must be friendly and personal
6. Must include a clear call to action

Bad example (too long and uses placeholders):
"Hey [Name]! 🤗 Your car deserves a wash - it's been [X] days since your last wash! And to make it even better, today only, we're offering you a 10% discount when you use the code WASH"

Good example (but create a unique one):
"Hi ${context.clientName}! 🚗 It's been ${context.daysSinceLastWash} days - your car needs some love! Get 10% off when you stop by today ✨"

Create a new, unique message that's shorter than the examples.`,
  [MessageType.APPOINTMENT_CONFIRMATION]: (context: MessageContext) => `
Generate an appointment confirmation message for ${context.clientName}.
Appointment time: ${context.preferredTime}
Car details: ${context.carDetails ? `${context.carDetails.color} ${context.carDetails.make} ${context.carDetails.model}` : 'their vehicle'}
Include:
1. Confirmation of the appointment time
2. What they should do to prepare
3. Reminder to bring keys
4. Estimated service duration
Make it friendly and professional.
`,
  // Add more templates as needed
}; 