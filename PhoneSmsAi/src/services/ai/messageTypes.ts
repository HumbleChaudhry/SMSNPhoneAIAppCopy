export enum MessageType {
  FOLLOW_UP = 'follow_up',
  SCHEDULING = 'scheduling',
  SERVICE_REMINDER = 'service_reminder',
  GENERAL_INQUIRY = 'general_inquiry',
  WASH_REMINDER = 'wash_reminder',
  APPOINTMENT_CONFIRMATION = 'appointment_confirmation'
}

export interface MessageContext {
  clientId: string;
  clientName: string;
  lastService?: Date;
  serviceType?: string;
  previousInteractions?: string[];
  carDetails?: {
    make?: string;
    model?: string;
    color?: string;
  };
  preferredTime?: string;
  timeOfDay?: string;
  daysSinceLastWash?: number;
}

const PROMPT_TEMPLATES = {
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
  [MessageType.WASH_REMINDER]: (context: MessageContext) => 
    `Generate a variation of the following message for the same client. Make it friendly and nice, but not sound generic like a robot.I want it to sound natural: Hi ${context.clientName}! Want a clean car? It's been ${context.daysSinceLastWash} days. Book this ${context.timeOfDay} for 10% off! 🚗✨`,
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

export { PROMPT_TEMPLATES }; 