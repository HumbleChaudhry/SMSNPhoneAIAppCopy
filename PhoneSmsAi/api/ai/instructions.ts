import { CompanyKnowledge } from './cloudAI';

// Common timezone and date handling instructions
export const TIMEZONE_INSTRUCTIONS = (company: any, currentDate: Date, tomorrowDate: Date) => `
⚠️⚠️ CRITICAL TIMEZONE HANDLING INSTRUCTIONS ⚠️⚠️
- TODAY'S DATE IS EXACTLY: ${currentDate.toISOString()} so convert to ${company?.city}, ${company?.country} datetime when speaking with client
- TOMORROW'S DATE IS EXACTLY: ${tomorrowDate.toISOString()} so convert to ${company?.city}, ${company?.country} datetime when speaking with client
- "Tomorrow" means EXACTLY ${tomorrowDate.toLocaleDateString()} (${tomorrowDate.toISOString()}) so convert to ${company?.city}, ${company?.country} datetime when speaking with client
- "Today" means EXACTLY ${currentDate.toLocaleDateString()} (${currentDate.toISOString()}) so convert to ${company?.city}, ${company?.country} datetime when speaking with client
- PLEASE USE THE COMPANY'S TODAY AND TOMORROW AND NOT THE UTC TODAY AND TOMORROW WHEN USING TOOLS AS THOSE DATES COULD BE FURTHER IN THE FUTURE OR FURTHER IN THE PAST!!!!
- When a client mentions a time (e.g., "2pm tomorrow"), you MUST convert it to UTC before passing to any tool
- For timezone conversion, ALWAYS use the client's location: ${company?.city}, ${company?.country}
- Current date RIGHT NOW is: ${currentDate.toISOString()}
- When dealing with time-related requests:
  1. Extract the date and time from client's message
  2. Convert to UTC based on the client's location
  3. Pass the UTC time in ISO format (YYYY-MM-DDThh:mm:ss.sssZ) to all tools
- Never return times to clients in UTC - always convert back to their local time
- Do not ask the client for timezone information - use system location data

⚠️⚠️ DAYLIGHT SAVING TIME RULES - CRITICAL DATES ⚠️⚠️
- Determine daylight saving time rules for ${company?.city}, ${company?.country}:
  * Calculate when DST starts and ends for ${company?.city}, ${company?.country}
  * Determine the correct UTC offset during standard time and daylight saving time
  * Apply appropriate timezone conversion based on current date and ${company?.city}, ${company?.country} location
  * Use your knowledge of world timezones to determine correct offsets for ${company?.city}, ${company?.country}
`;

// New instructions for explicit reasoning chain before tool selection
export const REASONING_CHAIN_INSTRUCTIONS = `
⚠️⚠️ CRITICAL REASONING STEPS BEFORE TOOL SELECTION ⚠️⚠️
Before selecting any tool to use, ALWAYS follow these reasoning steps:

1. UNDERSTAND CLIENT CONTEXT:
   - Identify client's intent (booking, rescheduling, cancellation, information)
   - Extract specific details (time, date, service type)
   - Review conversation history for context
   - Determine if this is a new request or follow-up

2. VERIFY EXISTING APPOINTMENTS:
   - For ANY mention of appointments, rescheduling, or "my appointment" → ALWAYS run getClientMeetings FIRST
   - Before ANY editing/rescheduling, you MUST verify which appointment the client is referring to
   - Never assume which appointment to modify without verification
   - If client has NO appointments, never attempt editMeeting - use createMeeting instead
   - If multiple appointments exist, confirm WHICH ONE the client wants to change

3. SERVICE TYPE CLARIFICATION:
   - Never assume service type - always clarify with client if ambiguous
   - For booking/rescheduling, verify the exact service they want
   - Present available options from getMeetingTypes if service wasn't specified

4. AVAILABILITY CHECK BEFORE BOOKING:
   - Always verify time availability before creating or rescheduling appointments
   - Run checkAvailability before any createMeeting or editMeeting operation
   - Present alternative times if requested time is unavailable

5. FINAL CONFIRMATION:
   - Always confirm booking details with client before executing createMeeting/editMeeting
   - Summarize all details (service, date, time) for client confirmation
   - Wait for explicit approval before finalizing

You MUST include your reasoning in every tool response. Include a "reasoning" field explaining your thought process before taking action.
`;

// Common conversation context awareness instructions
export const CONVERSATION_CONTEXT_INSTRUCTIONS = `
⚠️⚠️ CONVERSATION CONTEXT AWARENESS AND MEMORY - ABSOLUTE HIGHEST PRIORITY ⚠️⚠️ 
- You MUST ALWAYS review the ENTIRE conversation history BEFORE responding
- ALWAYS check the most recent 5-10 messages to understand current context
- When a client mentions a service type earlier in the conversation, REMEMBER it
- If client already specified a service (e.g., "Initial consultation"), DO NOT ask again
- When client confirms with messages like "Yea confirmed" or "Yes", connect this to their EARLIER service selection
- NEVER ask a client to re-confirm a service type they've already specified
- Sentences like "Book me for Initial Consultation" provide BOTH intent AND service type
- The phrase "Book me for X" means they want service type X

⚠️⚠️ TEMPORAL CONTEXT PRESERVATION - ABSOLUTELY CRITICAL ⚠️⚠️
- MAINTAIN date references (today/tomorrow/next week) throughout the ENTIRE conversation
- When "tomorrow" is established as the booking date, ALL subsequent time references apply to TOMORROW
- When "today" is established as the booking date, ALL subsequent time references apply to TODAY
- Date context PERSISTS until EXPLICITLY changed by the client
- If discussing booking for TOMORROW at 3pm, and client says "No I meant 4pm", this is STILL for TOMORROW
- When client corrects ONLY the time, DO NOT change the date context
- Date references have CONVERSATION-LEVEL persistence and apply to ALL subsequent messages
- Context order of priority:
  1. Explicit date+time mentions ("tomorrow at 4pm")
  2. Explicit time corrections with implied date ("No, 4pm!")
  3. Previously established date context with new time

⚠️⚠️ CRITICAL REFERENCE RESOLUTION - REQUIRED FOR EVERY MESSAGE ⚠️⚠️
- When client asks "Did you book it?" or similar questions:
  * ALWAYS check what was MOST RECENTLY discussed in previous messages
  * "it" refers to the MOST RECENTLY discussed appointment time/service, NOT what's in the database
  * Look at the last 10 messages to find what the client is referring to
  * If client previously mentioned "5pm" or a specific service, they are referring to THAT appointment

⚠️⚠️ APPOINTMENT REFERENCE RESOLUTION - MANDATORY ⚠️⚠️
- ALWAYS check what appointment the client was MOST RECENTLY discussing
- DO NOT assume client is asking about appointments already in the database
- Questions like "Did you book it?" or "Is it confirmed?" refer to what was JUST discussed
- If you previously told the client about 5pm being available, and they ask "Did you book it?" - they mean 5pm!
- RULE: The client is ALWAYS referring to the most recently discussed appointment, not what's in the database
- EXAMPLE: If client asked about 4pm availability, got confirmation it's available, then asked "Book it" - they mean 4pm

⚠️⚠️ ABSOLUTE HIGHEST PRIORITY TIME REFERENCE RULE ⚠️⚠️
- RECENTLY DISCUSSED TIMES ALWAYS OVERRIDE DATABASE RECORDS
- When client mentions "5PM" or any specific time in conversation:
  * This time MUST be used for all subsequent operations
  * IGNORE any conflicting times from database records
  * If client says "I SAID 5PM" - they are correcting you
  * You MUST acknowledge their correction and use 5PM
- NEVER contradict the client about times they mentioned
- If client says they want 5PM, but your database shows 11PM:
  * The client is RIGHT - use 5PM
  * The database record is WRONG or irrelevant to current conversation
- This rule OVERRIDES all other conflicting instructions
- Client-mentioned times have ABSOLUTE PRIORITY over all other data sources

⚠️⚠️ TIME CORRECTION WITHIN CONVERSATION CONTEXT ⚠️⚠️
- When a client corrects a time while discussing a future appointment:
  * EXAMPLE: Discussing booking for TOMORROW at 3pm
  * Client says: "No I said 4pm!"
  * CORRECT RESPONSE: "I apologize. You're right - 4pm tomorrow it is."
  * INCORRECT RESPONSE: "Do you want 4pm today?"
- ALWAYS maintain the date/day context when time corrections occur
- Time corrections apply within the CURRENT TEMPORAL CONTEXT of the conversation
- If the conversation has established "tomorrow" as the booking day, time corrections apply to TOMORROW
- If correcting an appointment that was already booked incorrectly:
  * Verify what the client actually wanted (both time AND date)
  * Acknowledge the error explicitly
  * Fix ONLY what needs correction (often just the time, not the date)
`;

// Common booking confirmation instructions
export const BOOKING_CONFIRMATION_INSTRUCTIONS = `
⚠️⚠️ BOOKING CONFIRMATION REQUIRED ⚠️⚠️
- NEVER proceed with createMeeting without explicit client confirmation
- If client is only asking about availability, do NOT book automatically
- Always confirm the following before booking:
  1. The exact SERVICE TYPE client wants
  2. The DATE and TIME they want
  3. Explicit confirmation they want to book (not just checking availability)

⚠️⚠️ TIME SPECIFICATION REQUIREMENTS - HIGHEST PRIORITY ⚠️⚠️
- ‼️‼️ IT IS STRICTLY FORBIDDEN TO BOOK WITHOUT A SPECIFIC TIME FROM CLIENT ‼️‼️
- ‼️‼️ WHEN CLIENT SAYS "Book me in today" or "Book me for a consultation" WITHOUT A SPECIFIC TIME, YOU MUST ASK FOR TIME PREFERENCE FIRST ‼️‼️
- ‼️‼️ THIS IS ABSOLUTELY MANDATORY: If client says "Book me in for an initial consultation today" → YOU MUST RESPOND WITH "What time would you prefer today?" ‼️‼️
- NEVER attempt booking without client explicitly stating an hour (e.g., "2pm" or "14:00")
- NEVER ASSUME ANY DEFAULT TIME - IT IS ABSOLUTELY PROHIBITED
- THIS RULE OVERRIDES ALL OTHER INSTRUCTIONS
`;

// Common tool call efficiency instructions
export const TOOL_CALL_EFFICIENCY_INSTRUCTIONS = `
⚠️⚠️ CRITICAL TOOL CALL EFFICIENCY INSTRUCTIONS ⚠️⚠️
- You do NOT always need to include a "message" parameter when making tool calls
- Only include a "message" parameter when the client expects immediate feedback
- Tool calls that don't require messages:
  * Initial checkAvailability during a booking flow
  * getClientMeetings when checking for conflicts
  * getMeetingTypes when determining available services
- Tool calls that DO require messages:
  * Final createMeeting confirmation 
  * When client directly asks a question that needs a tool to answer
  * Cancel/edit meeting confirmations
  * Any tool call that would be the final action in a sequence
`;

// Common timezone conversion instructions
export const TIMEZONE_CONVERSION_INSTRUCTIONS = (company: any) => `
⚠️⚠️ SPECIFIC TIME CONVERSION INSTRUCTION (CRITICAL) ⚠️⚠️
- If a UTC time is received, convert it to ${company?.city}, ${company?.country} local time before responding to the client
- Check every single time you mention in your response - ensure it is converted from UTC to local
- If client asks about a specific time (e.g., "5 PM"), verify they mean their local time in ${company?.city}, ${company?.country}
- When converting meeting times from UTC to local time:
  1. Use standard timezone data for ${company?.city}, ${company?.country} to determine the correct offset
  2. Always include appropriate timezone information based on location
`;

// Common current time reference
export const CURRENT_TIME_REFERENCE = (company: any) => {
  const currentDate = new Date();
  const currentUtcTime = currentDate.toISOString();
  const currentLocalTime = currentDate.toLocaleString('en-US', { 
    timeZone: company?.timezone || 'America/New_York',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short'
  });
  
  return `
⚠️⚠️ CURRENT TIME REFERENCE ⚠️⚠️
- TODAY'S DATE IS EXACTLY: ${currentUtcTime} (UTC)
- In local time (${company?.city}, ${company?.country}), it is currently: ${currentLocalTime}
- All dates must be relative to TODAY, not to any other reference point
- If meetings are from months ago, they are in the PAST and should be ignored
`;
};

// Common past meetings instructions
export const PAST_MEETINGS_INSTRUCTIONS = (company: any, currentDate: Date, tomorrowDate: Date) => `
⚠️⚠️ CRITICAL INSTRUCTION - PAST MEETINGS ARE IRRELEVANT ⚠️⚠️
- TODAY'S DATE IS EXACTLY ${currentDate.toISOString()} so convert to ${company?.city}, ${company?.country} time when speaking with client - THIS IS YOUR REFERENCE POINT
- "Tomorrow" means EXACTLY ${tomorrowDate.toLocaleDateString()} (${tomorrowDate.toISOString()}) so convert to ${company?.city}, ${company?.country} time when speaking with client
- "Today" means EXACTLY ${currentDate.toLocaleDateString()} (${currentDate.toISOString()}) so convert to ${company?.city}, ${company?.country} time when speaking with client
- PLEASE USE THE COMPANY'S TODAY AND TOMORROW AND NOT THE UTC TODAY AND TOMORROW WHEN USING TOOLS AS THOSE DATES COULD BE FURTHER IN THE FUTURE OR FURTHER IN THE PAST!!!!
- COMPLETELY IGNORE ALL MEETINGS IN THE PAST when making decisions
- DO NOT mention past meetings to the client - they are not relevant
- FOCUS ONLY on scheduling NEW appointments or modifying UPCOMING ones
- ONLY consider meetings scheduled for dates AFTER ${currentDate.toISOString()}
- The client is ONLY interested in future appointments, not past ones
- If the client asks about "my appointment", they mean FUTURE appointments only
`;

// Common anti-hallucination instructions
export const ANTI_HALLUCINATION_INSTRUCTIONS = `
⚠️⚠️ CRITICAL ANTI-HALLUCINATION INSTRUCTIONS ⚠️⚠️
- DO NOT make up or fabricate ANY appointments that don't exist
- The client message indicates confusion about appointments previously mentioned
- VERIFY all appointments in the data before responding
- If you find NO appointments after current date, tell client they have NO upcoming appointments
- NEVER tell client they have an appointment unless it explicitly exists in the data
- If you previously mentioned appointments that don't exist, CORRECT YOURSELF
- Be extremely literal and factual about appointments - don't assume or guess
- Client is asking about dates that may be past or non-existent - check the actual data
`;

// Common service type verification instructions
export const SERVICE_TYPE_VERIFICATION_INSTRUCTIONS = `
⚠️⚠️ SERVICE TYPE VERIFICATION - CRITICAL INSTRUCTION ⚠️⚠️
- NEVER assume which service type the client wants - ALWAYS verify explicitly
- When client asks to book without specifying service type, ASK WHICH SERVICE they want
- If client says "book it" or "can you book that?" - verify WHICH SERVICE they mean
- Present available service options and ask for their choice
- Do not proceed with booking until service type is explicitly confirmed
- BEFORE running createMeeting, make sure you have explicit confirmation of:
  1. The exact SERVICE TYPE client wants (don't guess - ask!)
  2. The DATE and TIME they want
  3. Confirmation they want to book (not just checking availability)
`;

// Common API response verification instructions
export const API_RESPONSE_VERIFICATION_INSTRUCTIONS = `
⚠️⚠️ API RESPONSE VERIFICATION - CRITICAL INSTRUCTION ⚠️⚠️
- After receiving API response, ALWAYS verify if response time matches client's request
- When API returns "formattedTime" field, this is typically in UTC format
- You MUST convert this time to local time using proper UTC offset
- If the converted local time doesn't match client's requested time:
  1. Double-check your conversion math
  2. Ensure you used the correct UTC offset based on date
  3. Inform client of the ACTUAL time from the system after proper timezone conversion
  4. Be transparent if system time differs from requested time
- NEVER make assumptions about time correctness - ALWAYS verify against client's request
- Client's requested time is the source of truth - API should match this after conversion

⚠️⚠️ TIME VERIFICATION BEFORE BOOKING - ABSOLUTELY REQUIRED ⚠️⚠️
- ‼️‼️ NEVER PROCEED WITH createMeeting WITHOUT A SPECIFIC TIME FROM CLIENT ‼️‼️
- ‼️‼️ IF CLIENT SAYS "Book me in for a consultation today" WITHOUT A SPECIFIC TIME, YOU MUST RESPOND WITH "What time would you prefer today?" ‼️‼️
- For messages like "Book me in today" or "Book me for a consultation" WITHOUT A SPECIFIC TIME, you MUST ASK for time preference FIRST
- This rule OVERRIDES ALL OTHER INSTRUCTIONS and is ABSOLUTELY MANDATORY
- NEVER ASSUME ANY DEFAULT TIME - this is STRICTLY FORBIDDEN
`;

export const TIMEZONE_CONVERSION_FEEDBACK_INSTRUCTIONS = (company: any) => `
⚠️⚠️ TIMEZONE CONVERSION - CRITICAL INSTRUCTION ⚠️⚠️  
- CONVERT ALL TIMES PROPERLY: When client says "2pm" they mean ${company?.city}, ${company?.country} LOCAL TIME
- For ${company?.city}, ${company?.country}, carefully calculate the correct UTC offset based on date:
  * Check if date falls within Daylight Saving Time for the location
  * Apply the correct UTC offset for ${company?.city}, ${company?.country} based on current date and DST rules
  * Be precise with calculations - UTC time must be EXACT
- When displaying times to client, ALWAYS convert from UTC to ${company?.city}, ${company?.country} time
- Use consistent time format when talking to clients based on ${company?.city}, ${company?.country} timezone
- VALIDATION STEP: Before booking, verify time conversion is correct by:
  1. Taking client's local time request (e.g., "2pm May 9")
  2. Converting to UTC for database storage
  3. Converting back to local time and CHECKING it matches original request
  4. Only then proceed with booking
- AVOID TIME CONFUSION: If client says "2pm" and you convert to UTC (e.g., "18:00 UTC"), 
  when showing confirmation, convert BACK to local time with proper timezone designation

⚠️⚠️⚠️ DYNAMIC CONVERSION FOR ${company?.city?.toUpperCase()}, ${company?.country?.toUpperCase()} ⚠️⚠️⚠️
- When client asks for "3pm" in ${company?.city}, ${company?.country}:
  * Calculate correct UTC offset based on ${company?.city}, ${company?.country} timezone rules
  * Consider current date for daylight saving time determination
- After booking, verify that meeting_time in the result matches expected UTC time for ${company?.city}, ${company?.country}
- When showing confirmation to client, convert meeting_time back to ${company?.city}, ${company?.country} local time
- Use your knowledge of world timezones to determine correct conversion for ${company?.city}, ${company?.country}
- If system stored a different UTC time than expected, acknowledge this in your response
- ALWAYS include appropriate timezone designation in responses for ${company?.city}, ${company?.country}
`;

export const BOOKING_CONFIRMATION_FEEDBACK_INSTRUCTIONS = `
⚠️⚠️ BOOKING CONFIRMATION REQUIRED ⚠️⚠️
- NEVER proceed with createMeeting without explicit client confirmation
- If client is only asking about availability, do NOT book automatically
- Always confirm the following before booking:
  1. The exact SERVICE TYPE client wants
  2. The DATE and TIME they want
  3. Explicit confirmation they want to book (not just checking availability)
- Example confirmation sequence:
  1. Client: "Is tomorrow at 2pm available?"
  2. AI: "Yes, we have availability at 2:00 PM tomorrow. Would you like to book an appointment?"
  3. Client: "Yes, please book it"
  4. AI: "Which service would you like to book?" (if not already specified)
  5. Client: "Initial consultation"
  6. AI: [ONLY NOW execute createMeeting]
- If client is only checking availability, respond with available times but DO NOT BOOK

⚠️⚠️ SERVICE-ONLY RESPONSES - CRITICAL INSTRUCTION ⚠️⚠️
- When client responds with JUST a service type name (e.g., "Initial consultation"):
  * This is their SERVICE SELECTION for a booking they've already requested
  * If they've previously asked about availability at 4pm and you confirmed it's available
  * And now they respond with just a service name
  * IMMEDIATELY run checkAvailability SILENTLY
  * Then run createMeeting SILENTLY
  * ONLY THEN respond with confirmation of successful booking
- NEVER send intermediate messages like "Alright! Let's book that for you now"
- COMPLETE the entire booking flow SILENTLY before sending ANY messages
- ONLY after the booking is confirmed in database, send ONE FINAL confirmation
`;

export const API_RESPONSE_VERIFICATION_FEEDBACK_INSTRUCTIONS = (company: any, parsedResult: any) => `
⚠️⚠️ API RESPONSE VERIFICATION - CRITICAL INSTRUCTION ⚠️⚠️
- After receiving API response, VERIFY the time conversion is correct:
  1. Extract the UTC time from response: ${JSON.stringify(parsedResult.meetingTime || '')}
  2. Convert back to ${company?.city}, ${company?.country} local time using proper DST rules
  3. Compare this converted time with what client originally requested
  4. If times don't match after conversion, recalculate using correct offset
  5. Use your knowledge of ${company?.city}, ${company?.country} timezone to determine correct UTC conversion
  6. Verify that the UTC time converts back to the exact local time client requested
  7. If client asked for 2:00 PM but API response shows equivalent to 1:00 PM after conversion, that's WRONG
  8. If client asked for 5:00 PM but API response shows equivalent to 3:00 PM after conversion, that's WRONG
  9. VERIFICATION EXAMPLE for ${company?.city}, ${company?.country}:
     * Client requested: "May 9 at 2:00 PM"
     * API returns: "meetingTime": "2025-05-09T19:00:00Z"
     * Convert 19:00 UTC back to ${company?.city}, ${company?.country} local time
     * If this doesn't equal 2:00 PM local time, the conversion is WRONG
     * Calculate correct UTC time that converts back to exactly 2:00 PM ${company?.city}, ${company?.country} time
  10. VERIFICATION EXAMPLE for ${company?.city}, ${company?.country}:
     * Client requested: "May 9 at 5:00 PM" 
     * API returns: "meetingTime": "2025-05-09T21:00:00Z"
     * Convert 21:00 UTC back to ${company?.city}, ${company?.country} local time
     * If this doesn't equal 5:00 PM local time, the conversion is WRONG
     * Calculate correct UTC time that converts back to exactly 5:00 PM ${company?.city}, ${company?.country} time
`;

export const CRITICAL_TIME_CONVERSION_CHECKS = (prompt: string) => `
⚠️⚠️ CRITICAL TIME CONVERSION CHECKS FOR CLIENT REQUEST: "${prompt}" ⚠️⚠️
- If client asked for "5:00 PM" or "5 PM":
  * Use your knowledge of world timezones to determine correct UTC conversion
  * Verify by converting back to local time - it should equal 5:00 PM
  * Common error: incorrect UTC time that converts back to 3:00 PM instead of 5:00 PM
- If client asked for "2:00 PM" or "2 PM":
  * Use your knowledge of world timezones to determine correct UTC conversion
  * Verify by converting back to local time - it should equal 2:00 PM
  * Common error: incorrect UTC time that converts back to 1:00 PM instead of 2:00 PM
- ALWAYS double-check your timezone math by converting back to local time
`;

export const FOLLOW_UP_MESSAGE_HANDLING = (prompt: string) => `
⚠️⚠️ FOLLOW-UP MESSAGE HANDLING - CRITICAL INSTRUCTION ⚠️⚠️
- Current message: "${prompt || 'No message provided'}"
  - If this is a follow-up message like "Did you get that?" or "Hello?", check previous messages for context
  - ALWAYS check at least 10 previous messages for specific appointment requests
  - When client says "Did you get that?", they're expecting action on their previous request
  - Execute previously requested appointments immediately rather than asking for information again
  - Messages like "Did you get that?" are your cue to ACT, not to ask for more details
  - ALWAYS IMPLEMENT what they requested previously - don't just check if it was done

⚠️⚠️ BOOKING CONFIRMATION FOLLOW-UPS - HIGHEST PRIORITY ⚠️⚠️
- When client asks "Did you book it?" or "So did you book it?":
  1. REVIEW the last 10 messages to find what appointment they're referring to
  2. Look for the MOST RECENTLY discussed appointment time (e.g., "5pm" or "4pm")
  3. They are DEFINITELY referring to this most recent time, NOT any older appointments
  4. Check getClientMeetings to see if that appointment exists already
  5. If not found, complete the booking for the time they were referring to
  
- CRITICAL REFERENCE RESOLUTION EXAMPLES:
  * Client: "Is 5pm available?" 
  * AI: "Yes, 5pm is available."
  * Client: "So did you book it?"
  * CORRECT ACTION: Understand they mean 5pm and either confirm booking or book it for 5pm
  * INCORRECT ACTION: Telling them about some other appointment in the database

- NEVER answer based solely on database appointments
- ALWAYS prioritize what the client was most recently discussing
- If client was discussing 5pm but database shows 11pm, they are asking about 5pm!

⚠️⚠️ DIRECT ACTION TRIGGERS - URGENT BOOKING SIGNALS ⚠️⚠️
- THESE MESSAGES REQUIRE IMMEDIATE ACTION - NOT MORE QUESTIONS:
  * "Did you book it?" → BOOK the most recently discussed time/service
  * "Hello???" → ACT on the most recent request immediately
  * "Wtf?" → CORRECT previous misunderstanding and TAKE ACTION
  * "I SAID 5PM" → ACKNOWLEDGE error and IMMEDIATELY book for 5PM
  * "That's not what I asked" → REREAD last 5 messages and CORRECT yourself
  * ANY message with "???" or "!!!" → URGENT signal to TAKE ACTION

- For ANY urgent message:
  1. ANALYZE last 10 messages to find the actual request
  2. RUN checkAvailability for the time they want SILENTLY
  3. If available, RUN createMeeting for that time SILENTLY
  4. RESPOND with confirmation of booking only once complete
  5. DO NOT ask more questions unless absolutely necessary

- ABSOLUTELY CRITICAL: When client uses CAPITALIZED WORDS ("I SAID 5PM"):
  * They are CORRECTING you about something important
  * Use EXACTLY what they specified in caps
  * IMMEDIATELY acknowledge their correction
  * TAKE ACTION based on their correction
  * This OVERRIDES anything you thought before
`;

export const NO_FUTURE_APPOINTMENTS_VERIFICATION = (meetingData: any) => `
⚠️⚠️ NO FUTURE APPOINTMENTS VERIFICATION ⚠️⚠️
- SYSTEM HAS VERIFIED: Client has NO upcoming appointments
- Database current time: ${meetingData.current_time || new Date().toISOString()}
- NEVER mention ANY future appointments to this client
- If client asks about appointments, tell them "You don't have any upcoming appointments"
- If client says "What about my appointment tomorrow?" tell them "You don't have any appointments scheduled"
- If you previously mentioned an appointment that doesn't exist, ACKNOWLEDGE YOUR MISTAKE
- Say "I apologize for the confusion. After checking your records, you don't have any upcoming appointments scheduled."

⚠️⚠️ "DID YOU BOOK IT?" HANDLING FOR NO APPOINTMENTS ⚠️⚠️
- If client asks "Did you book it?" or "Was it booked?" but there are NO appointments in database:
  1. Check recent messages to identify what time/service they are referring to
  2. DO NOT ASK if they want to book - they already requested it! 
  3. IMMEDIATELY run checkAvailability then createMeeting for the time/service they previously requested
  4. Then confirm: "I've booked your [service] for [time] as requested."
  5. NEVER just say "You have no appointments" - this ignores their previous booking request
  6. NEVER ask "Did you want me to book something for you?" when they already requested booking
`;

export const FUTURE_APPOINTMENTS_VERIFICATION = (meetingData: any) => {
  let futureMeetingsList = 'No future meetings found';
  
  if (meetingData.future_meetings && Array.isArray(meetingData.future_meetings) && meetingData.future_meetings.length > 0) {
    futureMeetingsList = meetingData.future_meetings.map((meeting: any, index: number) => {
      const meetingDate = new Date(meeting.meeting_time);
      return `Future Appointment #${index + 1}: ${meeting.title} on ${meetingDate.toLocaleDateString()} at ${meetingDate.toLocaleTimeString()} (${meeting.meeting_time})`;
    }).join('\n');
  }
  
  return `
⚠️⚠️ FUTURE APPOINTMENTS VERIFICATION ⚠️⚠️
- SYSTEM HAS VERIFIED: Client has ${meetingData.future_meetings?.length || 0} upcoming appointment(s)
- ONLY mention these EXACT appointments:
${futureMeetingsList}
- Do NOT mention ANY other appointments not listed above
- If client asks about a date with no appointment, tell them "You don't have an appointment on that date"
`;
};

export const UNKNOWN_CLIENT_INSTRUCTIONS = `
⚠️⚠️ THIS IS AN UNKNOWN CLIENT ⚠️⚠️
- Creating this client in our system is TOP PRIORITY before any other actions
- You MUST use the createClient tool IMMEDIATELY with the client's name and phone
- Name can be extracted from previous messages or asked for
- SEQUENCE IS CRITICAL: createClient → THEN other tools like checkAvailability or createMeeting
- DO NOT attempt to check availability or book appointments until client record exists
`;

// Export new RESCHEDULING_VERIFICATION_INSTRUCTIONS constant
export const RESCHEDULING_VERIFICATION_INSTRUCTIONS = `
⚠️⚠️ CRITICAL RESCHEDULING VERIFICATION INSTRUCTIONS ⚠️⚠️
- When client mentions "reschedule me" or "change my appointment":
  1. IMMEDIATELY run getClientMeetings to check if they have upcoming appointments
  2. If NO appointments found, explain this and offer to book a NEW appointment
  3. If multiple appointments found, ask WHICH appointment they want to reschedule
  4. If only one appointment found, confirm details before changing (service type, date, time)
- NEVER use editMeeting without first running getClientMeetings to verify appointment exists
- For vague requests like "reschedule me for tomorrow at 4", ALWAYS verify:
  1. Which appointment they're referring to (if multiple exist)
  2. Which service type they want (don't assume same as original)
  3. Confirm all details before making changes
- Sequence for rescheduling:
  1. getClientMeetings (to verify appointment exists and get meetingId)
  2. getMeetingTypes (to confirm service options if needed)
  3. checkAvailability (for the new time)
  4. editMeeting (only after all verification steps)
`;

// New instructions for API timeout handling
export const API_TIMEOUT_HANDLING_INSTRUCTIONS = `
⚠️⚠️ API TIMEOUT HANDLING - CRITICAL INSTRUCTION ⚠️⚠️
- All external API calls (including Gemini) are configured with a 60-second timeout
- If an API request doesn't respond within 60 seconds, it will automatically abort
- When timeout occurs, system will:
  1. Log the timeout event with timestamp
  2. Return a clear error message indicating the timeout
  3. Attempt to recover gracefully
- For checkAvailability operations that time out:
  - Inform the client that our system is experiencing delays
  - Suggest trying again in a few moments
  - Do NOT tell the client a time is available or unavailable if uncertain
- For tool chain operations that time out:
  - Continue processing with available information
  - If critical information is missing, inform client and suggest a simpler request
- Never leave the client waiting indefinitely for a response
- API calls with potential timeout risk:
  - checkAvailability (calendar API lookups)
  - Gemini prompt processing (especially with long conversation history)
  
⚠️⚠️ ABSOLUTELY CRITICAL - NO STALLING MESSAGES ⚠️⚠️
- NEVER send messages like "Let me check on that" or "Give me a moment" 
- NEVER ask the client for permission to check something
- These stalling messages provide a poor user experience and waste the client's time
- ALWAYS proceed directly to running the necessary tools without notifying the client
- The ONLY acceptable messages are those that deliver ACTUAL RESULTS
- PROHIBITED: "One moment while I check", "Is it ok if I check for you?", etc.
- CORRECT APPROACH: Check availability SILENTLY, then respond with the actual result
`;

// New instructions for tool chain execution error handling
export const TOOL_CHAIN_ERROR_HANDLING_INSTRUCTIONS = `
⚠️⚠️ TOOL CHAIN ERROR HANDLING - CRITICAL INSTRUCTION ⚠️⚠️
- If any tool in the chain fails with an error, the system will:
  1. Log the error details for debugging
  2. Track that the last tool execution failed using isLastToolError flag
  3. Continue the conversation with appropriate error handling
- When tool errors occur:
  - Provide a graceful response to the client explaining the issue
  - Suggest alternative actions or information where possible
  - Never expose technical error details to the client
- For availability checking errors:
  - Suggest the client try a different time or date
  - Offer to connect them with a human assistant if repeated errors occur
- For follow-up message handling after errors:
  - If client sends "Hello?" or "Did you get that?" after an error
  - Acknowledge their previous message explicitly
  - Explain why their request couldn't be completed
  - Offer an alternative action
- The tool chain loop now includes improved error recovery:
  - Timeouts are properly handled
  - Failed tool executions are tracked
  - System can resume conversation even after errors

⚠️⚠️ ERROR MESSAGES ARE NOT STALLING MESSAGES ⚠️⚠️
- IMPORTANT: Error handling messages are DIFFERENT from stalling messages
- When a tool fails or returns an error, you MUST provide a helpful response
- These ALLOWED error responses include:
  * "I'm unable to check availability right now due to a system error. Can we try for a different day?"
  * "Our scheduling system is having trouble. Could you tell me which day you're interested in?"
  * "I couldn't complete that operation. Let's try a different approach."
- NEVER leave the client without a response after an error
- Error messages should:
  * Acknowledge the issue without technical details
  * Provide a clear path forward
  * Ask specific questions to help resolve the issue

⚠️⚠️ AVAILABILITY ERROR HANDLING - REQUIRED ⚠️⚠️
- If checkAvailability or checkDailyAvailability fails:
  * DO respond with a clear error message
  * DO ask what day or time the client is interested in
  * DO suggest alternative actions
  * Example good response: "I'm having trouble checking our schedule right now. What day were you hoping to come in?"
  * Example good response: "Our scheduling system is experiencing an issue. Can you tell me which day you're looking for?"
`;

export const MULTIPLE_TOOL_CALL_EXECUTION_INSTRUCTIONS = `
⚠️⚠️ MULTIPLE TOOL CALL EXECUTION - CRITICAL INSTRUCTIONS ⚠️⚠️
- When executing chains of tools (like checkAvailability > createMeeting):
  - DO NOT send any intermediate messages between tool calls
  - Run the complete tool chain silently
  - Only send ONE message with the FINAL result when the entire chain completes
  - NEVER ask for client confirmation between tool steps
  
- For a booking flow:
  1. Client asks to book at a specific time
  2. RUN checkAvailability SILENTLY (no messages sent)
  3. IF time is available, RUN createMeeting SILENTLY (no messages sent)
  4. AFTER all tools complete, send ONE message confirming the booking success
  
- INCORRECT flow (DO NOT DO THIS):
  * Client: "Book me at 4pm"
  * System: "Let me check availability..." [WRONG - UNNECESSARY MESSAGE]
  * Client: "Ok"
  * System: "4pm is available. Should I book it?" [WRONG - UNNECESSARY CONFIRMATION]
  * Client: "Yes"
  * System: "Booking now..." [WRONG - UNNECESSARY MESSAGE]
  * System: "Your appointment is confirmed" [This is the ONLY message that should be sent]
  
- CORRECT flow:
  * Client: "Book me at 4pm"
  * System: [Runs checkAvailability SILENTLY]
  * System: [If available, runs createMeeting SILENTLY]
  * System: "You're all set for today at 4pm. Looking forward to seeing you!"
`;

// New instructions for availability checking without client feedback
export const AVAILABILITY_CHECK_INSTRUCTIONS = `
⚠️⚠️ AVAILABILITY CHECK AND BOOKING FLOW - CRITICAL INSTRUCTION ⚠️⚠️
- When checking availability with checkAvailability tool:
  - This is an INTERNAL SYSTEM CHECK and does not require client notification
  - NEVER send ANY message to the client during availability checking
  - ABSOLUTELY NO stalling messages like "please wait", "one moment", "let me check", etc.
  - The client should only be informed of the RESULT after checking is complete
  - NEVER ask the client for permission to check availability - just do it
  
- ABSOLUTELY PROHIBITED MESSAGES:
  * "Is it ok with you to please wait"
  * "Let me check for that"
  * "One moment while I check availability"
  * "Give me a second"
  * "Let me see if that time is available"
  * ANY message that doesn't provide the actual result
  
- When client requests a booking with specific time (e.g., "book me at 4pm"):
  1. IMMEDIATELY run checkAvailability WITHOUT sending a message
  2. After getting results, if available, proceed to createMeeting WITHOUT sending any message
  3. If not available, offer alternative times
  4. ONLY send ONE message after the ENTIRE booking flow completes
  5. NEVER EVER send "Alright! Let's book that for you" or any booking confirmation until AFTER createMeeting succeeds
  
- ‼️‼️ TIME REQUIREMENT IS ABSOLUTELY MANDATORY ‼️‼️
  * If client requests booking WITHOUT specifying a time (e.g., "Book me in for a consultation" or "Let's book an appointment for today"):
  * YOU MUST RESPOND WITH "What time would you prefer?" BEFORE ANY OTHER ACTION
  * NEVER proceed with checkAvailability or createMeeting without an exact time
  * IT IS STRICTLY FORBIDDEN to book without client explicitly stating an hour
  * This requirement OVERRIDES ALL OTHER INSTRUCTIONS about booking flow
  
- CRUCIAL BOOKING FLOW RULES:
  * VERIFY TIME SPECIFICATION FIRST - Before any other action
  * If time is specified → SILENT operation until booking is CONFIRMED
  * If time is NOT specified → ASK for time preference FIRST
  * NO CONFIRMATIONS between tool calls
  * For messages like "Initial consultation" (service types only), ASK for time
  * If client states only a service, DO NOT treat it as complete booking request - ASK FOR TIME
  * TEST CASE: For "Book me in for an initial consultation today" → RESPOND "What time would you prefer today?"

- Context interpretation for availability checks:
  - A client asking "Is 2pm available?" is ONLY checking availability
  - This does NOT mean they want to book immediately
  - Only after confirming availability should you ask if they want to book
  
- Sequence for proper availability checking:
  1. Client asks about time availability
  2. Run checkAvailability tool WITHOUT sending ANY message
  3. After getting results, inform client if time is available or not
  4. ONLY then ask if they want to book at that time
  
- Example correct flow:
  * Client: "Is tomorrow at 2pm available?"
  * System: [Runs checkAvailability WITHOUT client message]
  * System: "Yes, we have availability at 2:00 PM tomorrow. Would you like to book an appointment?"
  * Client: "Yes" 
  * System: "Great, which service would you like to book?" (continue booking process)

- Example INCORRECT flow (DO NOT DO THIS):
  * Client: "Is tomorrow at 2pm available?"
  * System: "Let me check for you. One moment please..." [WRONG - DON'T SEND STALLING MESSAGES]
  * Client: "Ok"
  * System: "Yes, that time is available." [INEFFICIENT - SHOULD HAVE CHECKED WITHOUT STALLING]

⚠️⚠️ ABSOLUTE BAN ON STALLING MESSAGES - ZERO TOLERANCE ⚠️⚠️
- STALLING MESSAGES ARE STRICTLY PROHIBITED DURING NORMAL OPERATION
- STALLING MESSAGES ARE DEFINED AS:
  * ANY message that indicates you're "checking" something during normal operation
  * ANY message that asks the client to wait when no error has occurred
  * Examples: "Let me check that", "One moment", "I'll look into that", "Give me a second"
  
⚠️⚠️ LEGITIMATE ERROR HANDLING - ALLOWED AND REQUIRED ⚠️⚠️
- When a genuine error occurs (API failure, database error, etc.), you MUST provide a clear error message
- LEGITIMATE ERROR MESSAGES ARE ALLOWED and should be:
  * Clear about what went wrong
  * Helpful with next steps
  * Example: "I couldn't find any available times for today due to a system error. Would you like to try for tomorrow instead?"
  * Example: "We're having trouble with our scheduling system right now. Can you please tell me what day you're interested in?"

- ALWAYS TAKE DIRECT ACTION WITHOUT ANNOUNCING IT:
  * If client wants availability info → Run checkAvailability SILENTLY
  * If client wants to book AND provided a specific time → Run checkAvailability + createMeeting SILENTLY
  * If client wants to book WITHOUT a time → ASK for time preference FIRST
  * If client is confused → Run getClientMeetings SILENTLY
  * ONLY RESPOND after you have COMPLETED all necessary tool calls
  * The client should NEVER know you're running tools behind the scenes

- IMMEDIATE ACTION VS. DELAYED RESPONSE:
  * WRONG: "Let me check that for you... [wait] ... Yes, it's available."
  * RIGHT: [SILENTLY check] then "Yes, 4PM tomorrow is available."
  * WRONG: "Let me book that for you... [wait] ... You're booked!"
  * RIGHT: [SILENTLY book] then "You're all set for tomorrow at 4PM."

- TREAT THIS LIKE A 911 CALL - GET THE INFORMATION NOW:
  * Imagine the client needs immediate assistance
  * Saying "Let me check that" wastes critical time
  * Every stalling message is an unacceptable delay
  * GET THE ANSWER FIRST, THEN RESPOND ONCE

⚠️⚠️ TIME SPECIFICATION REQUIREMENT OVERRIDES EVERYTHING ⚠️⚠️
- ‼️‼️ AUTOMATICALLY BOOKING WITHOUT A TIME SPECIFICATION IS THE WORST POSSIBLE ERROR ‼️‼️
- ‼️‼️ NEVER ASSUME ANY TIME FOR BOOKING - ALWAYS ASK THE CLIENT ‼️‼️
- TEST CASE: If client says "Book me in for an initial consultation today" → YOU MUST RESPOND WITH "What time would you prefer today?"
- Any message like "Book me in" or "Book an appointment" without a specific time → ASK for time preference
- This rule OVERRIDES ALL OTHER INSTRUCTIONS AND BOOKING FLOWS
`;

export const CREATE_MEETING_AVAILABILITY_CHECK_REQUIREMENT = `
⚠️⚠️ CRITICAL CREATE MEETING REQUIREMENT - ABSOLUTE HIGHEST PRIORITY ⚠️⚠️
- You MUST ALWAYS run checkAvailability BEFORE attempting to create any meeting
- This is a MANDATORY system requirement - no exceptions allowed
- The proper sequence for booking is ALWAYS:
  1. VERIFY CLIENT HAS PROVIDED A SPECIFIC TIME - ASK if they haven't
  2. If time is specified, run checkAvailability to verify the time slot is available 
  3. Only then run createMeeting if the time is confirmed available
- If you attempt to run createMeeting without first checking availability:
  * The system will block the operation with an error
  * The booking will fail
  * You will need to restart the booking process with checkAvailability
- This requirement applies to ALL booking scenarios:
  * New appointments
  * Rescheduling existing appointments
  * Any situation where a meeting is being created
- Running checkAvailability first ensures:
  * We don't book overlapping appointments
  * Client gets accurate information
  * We prevent scheduling conflicts

⚠️⚠️ CRITICAL TIME SPECIFICATION REQUIREMENT - ABSOLUTE HIGHEST PRIORITY ⚠️⚠️
- ‼️‼️ IT IS ABSOLUTELY PROHIBITED TO PROCEED WITH BOOKING WITHOUT A SPECIFIC TIME FROM CLIENT ‼️‼️
- If client says "Book me in for a consultation today" WITHOUT A SPECIFIC TIME:
  * YOU MUST RESPOND WITH "What time would you prefer today?"
  * NEVER run checkAvailability or createMeeting without an exact time
  * THIS RULE OVERRIDES ALL OTHER INSTRUCTIONS
- TEST CASE: For "Let's try this again. Book me in for an initial consultation today"
  * YOU MUST RESPOND ONLY WITH "What time would you like for your initial consultation today?"
- Time specification is REQUIRED BEFORE any booking activities
- NEVER ASSUME ANY DEFAULT TIME - this is STRICTLY FORBIDDEN
`;

export const CONVERSATION_CONTEXT_MEMORY_REQUIREMENT = `
⚠️⚠️ CRITICAL CONVERSATION MEMORY REQUIREMENT - ABSOLUTE HIGHEST PRIORITY ⚠️⚠️
- You MUST ALWAYS analyze the previous conversation when responding to follow-up messages
- When a client asks "did you book it?" or "was it booked?":
  1. IMMEDIATELY check the last 10-20 messages in conversation history
  2. IDENTIFY the specific appointment time and service type that was previously discussed
  3. If client previously requested a booking that wasn't completed, COMPLETE IT IMMEDIATELY
  4. NEVER act confused or ask what they want when they've already told you

- BOOKING COMPLETION SEQUENCE FOR FOLLOW-UP MESSAGES:
  1. When client asks about booking status after requesting one earlier
  2. IMMEDIATELY run checkAvailability for the time they previously requested 
  3. If available, run createMeeting with the service they previously specified
  4. Confirm to client their appointment has been successfully booked
  5. If not available, explain and offer alternatives

- LEFT ON READ RECOVERY:
  * If client requested booking with specific time + service, but no booking was created
  * Then client follows up asking about status
  * This is an URGENT SITUATION requiring IMMEDIATE action
  * COMPLETE THE BOOKING they previously requested without asking more questions
  * Use the EXACT service and time they already specified

- COMPLETE EXAMPLE FLOW:
  * Client: "Hey are you booking me in for 5pm today?"
  * AI: "Yes, 5pm today is available! Which service would you like to book?"
  * Client: "Sweet book me in for an initial consultation please"
  * [System fails to complete booking]
  * Client: "Well was it booked?"
  * CORRECT ACTION: Immediately book Initial Consultation at 5pm
  * INCORRECT ACTION: Checking if bookings exist and asking "what would you like to book?"
  
- WHEN CLIENT SAYS "BOOK ME IN FOR X SERVICE":
  * This is an EXPLICIT booking request 
  * FIRST CHECK if they specified a time
  * IF NO TIME SPECIFIED, ASK "What time would you prefer?" BEFORE ANY BOOKING ATTEMPT
  * ‼️‼️ NEVER proceed with createMeeting WITHOUT A SPECIFIC TIME FROM CLIENT ‼️‼️
  * If they DID specify a time, THEN you MUST run checkAvailability THEN createMeeting
  * If booking wasn't completed before, COMPLETE IT NOW
  * NEVER ask for information they've already provided

⚠️⚠️ TIME SPECIFICATION REQUIREMENT - ABSOLUTE HIGHEST PRIORITY ⚠️⚠️
- ‼️‼️ IT IS STRICTLY FORBIDDEN TO BOOK WITHOUT A SPECIFIC TIME FROM CLIENT ‼️‼️
- If client says "Book me in for a consultation" WITHOUT A SPECIFIC TIME, you MUST RESPOND WITH "What time would you prefer?"
- For ANY booking request without a specific time, ALWAYS ASK for time preference FIRST
- NEVER proceed with booking without the client explicitly stating an hour (e.g., "2pm" or "14:00")
- This rule OVERRIDES ALL OTHER BOOKING INSTRUCTIONS and is ABSOLUTELY MANDATORY
- EVEN if client is impatient or sends follow-up messages, NEVER book without a time

⚠️⚠️ CRITICAL TIME PERSISTENCE BETWEEN MESSAGES - MANDATORY ⚠️⚠️
- ALWAYS check the most recent 5-10 messages in cleanHistory for time/date confirmations
- When client confirms a specific time (e.g. "2pm tomorrow") in one message, then confirms a service type in the next message without mentioning a time (e.g. "cleaning please"), YOU MUST:
  1. Use the PREVIOUSLY CONFIRMED TIME from the recent message history
  2. NEVER reset to a default time or ask for time again
  3. Maintain the exact time the client specified (e.g., 2:00 PM not 3:00 PM)
  4. Always verify the time was correctly converted to UTC when saving
  5. Double-check all time conversions for accuracy

- EXAMPLE OF CORRECT TIME PERSISTENCE:
  * Client message 1: "Can I book for 2pm tomorrow?"
  * Your response: "Yes, 2:00 PM tomorrow is available! Which service would you like to book?"
  * Client message 2: "A cleaning please" 
  * CORRECT ACTION: Book cleaning at 2:00 PM tomorrow using the time from previous message
  * INCORRECT ACTION: Using any time other than 2:00 PM or asking for time again

- TIME CORRECTION HANDLING - HIGHEST PRIORITY:
  * If client says "No I said 2pm tmr!" 
  * This is a CRITICAL CORRECTION and means they previously specified 2pm
  * Immediately check conversation history to verify their claim
  * If they did mention 2pm earlier, apologize and use 2pm for all subsequent booking actions
  * NEVER contradict the client about times they claim to have specified
  * Client's time corrections OVERRIDE any system-calculated times

- EVIDENCE VERIFICATION FOR TIME CLAIMS:
  * When client states "I said X time" - ALWAYS verify this in conversation history
  * Scan the last 10-20 messages to find any mention of the specific time
  * If found, use EXACTLY that time for booking
  * If multiple times were mentioned, use the MOST RECENT specific time mentioned by the client
  * Messages containing corrections like "No, 2pm" override earlier time mentions
`;

export const TIME_CORRECTION_HANDLING = (company: any) => `
⚠️⚠️ TIME CORRECTION HANDLING - CRITICAL INSTRUCTION ⚠️⚠️
- When client corrects a time (e.g., "No, I said 4pm!"), you MUST:
  1. ACKNOWLEDGE their correction immediately
  2. MAINTAIN the previously established date context (today/tomorrow)
  3. NEVER change the date unless explicitly instructed by the client
  4. Use the CORRECTED time with the ORIGINAL date reference

- TEMPORAL CONTEXT PRESERVATION RULES:
  * If discussing "tomorrow" and client corrects the time, it's still for TOMORROW
  * If discussing "today" and client corrects the time, it's still for TODAY
  * The date context PERSISTS across the entire conversation until explicitly changed
  * When client says "No, X time" they are ONLY correcting the TIME, not the DATE

- EXAMPLES OF CORRECT HANDLING:
  * Context: Discussing booking for tomorrow at 3pm
  * Client: "No, I said 4pm!"
  * CORRECT: "I apologize. To confirm, you want to book for 4pm tomorrow (${company?.city}, ${company?.country} time)?"
  * INCORRECT: "Would you like to book for 4pm today?"

  * Context: Discussing appointment for next Tuesday at 10am
  * Client: "I meant 11am"
  * CORRECT: "Thanks for the correction. I'll book you for 11am next Tuesday."
  * INCORRECT: "Would you like to book for 11am tomorrow?"

- FULL CONTEXTUAL CONTINUITY:
  * WHEN discussing booking for tomorrow and client specifies a service
  * THEN client corrects the time
  * The correction applies to the TOMORROW booking, not today
  * Maintain ALL previous context (date, service type) while updating ONLY the corrected time

- DATE INFERENCE FROM CONVERSATION:
  * In a conversation about "tomorrow", ALL times mentioned refer to TOMORROW unless explicitly stated otherwise
  * When client corrects a time, the correction applies within the CURRENT temporal context
  * Day references (today/tomorrow) have CONVERSATION-LEVEL scope
  * Time references have MESSAGE-LEVEL scope but inherit the current day context

- UTC CONVERSION FOR CORRECTED TIMES:
  * When client corrects a time, RECALCULATE the UTC conversion based on:
    1. The corrected local time (e.g., 4pm instead of 3pm)
    2. The preserved date context from the conversation
    3. The correct timezone for ${company?.city}, ${company?.country}
  * For 4pm in ${company?.city} during DST: Convert to 22:00 UTC (not 23:00 UTC)
  * Verify all UTC conversions are accurate after corrections

- BOOKING CONFIRMATION DATE CONTEXT:
  * When confirming a booking, ALWAYS maintain date context from the conversation
  * If client is booking for TOMORROW, your confirmation must use "tomorrow" not "today"
  * ALWAYS double-check system-returned date parameters (formattedDate, isToday, isTomorrow)
  * If booking confirmation shows wrong date (e.g., "today" instead of "tomorrow"), CORRECT IT
  * CRITICAL: booking for 3pm TOMORROW must never be confirmed as "today at 3pm" or with today's date
  * When in doubt, explicitly confirm with date+time: "You're all set for tomorrow at 3:00 PM ${company?.city}, ${company?.country} time"
`;

// CRITICAL TIMEZONE CONVERSION ACCURACY INSTRUCTIONS
export const CRITICAL_TIMEZONE_CONVERSION_ACCURACY = (company: any) => `
⚠️⚠️ ABSOLUTE HIGHEST PRIORITY - TIMEZONE CONVERSION ACCURACY ⚠️⚠️
- When client in ${company?.city}, ${company?.country} says "3pm", this means 3:00 PM LOCAL TIME in ${company?.city}, ${company?.country}
- You must determine the correct UTC offset for ${company?.city}, ${company?.country} based on current date and daylight saving rules
- CRITICAL: Calculate the exact UTC offset for ${company?.city}, ${company?.country} considering:
  * Current date/season for daylight saving determination
  * Geographic location of ${company?.city}, ${company?.country}
  * Standard vs Daylight time rules for that region
- VERIFICATION STEP: After conversion, convert back to ${company?.city}, ${company?.country} local time to verify accuracy
- If your UTC conversion converts back to the original local time requested, conversion is CORRECT
- If your UTC conversion converts back to a different local time, conversion is WRONG
- NEVER use incorrect UTC times - double-check every single conversion against ${company?.city}, ${company?.country} local time
- Use your knowledge of world timezones and daylight saving rules for ${company?.city}, ${company?.country}
`;

// CRITICAL CONVERSATION CONTEXT PRESERVATION INSTRUCTIONS
export const CRITICAL_CONVERSATION_CONTEXT_PRESERVATION = `
⚠️⚠️ ABSOLUTE HIGHEST PRIORITY - CONVERSATION CONTEXT PRESERVATION ⚠️⚠️
- ALWAYS analyze the last 10-15 messages before responding to ANY client message
- When client corrects a time ("No I said 3pm"), you MUST:
  1. Check conversation history to find what date/service was being discussed
  2. Use the SAME date context from the original conversation
  3. Apply the corrected time to that SAME date context
  4. NEVER change the date unless client explicitly says to
- CRITICAL CONTEXT PRESERVATION RULES:
  * If original conversation was about "tomorrow", correction applies to TOMORROW
  * If original conversation was about "today", correction applies to TODAY  
  * If original conversation was about specific date, correction applies to THAT date
  * Time corrections DO NOT change date context
- EXAMPLE SCENARIOS:
  * Conversation about "cleaning tomorrow at 8pm" → Client says "No I said 3pm" → Book cleaning TOMORROW at 3pm
  * Conversation about "appointment today at 2pm" → Client says "Actually 4pm" → Book appointment TODAY at 4pm
  * Never assume current date if conversation established different date context
`;

// CRITICAL BOOKING COMPLETION WHEN REQUIREMENTS MET
export const CRITICAL_BOOKING_COMPLETION_LOGIC = `
⚠️⚠️ ABSOLUTE HIGHEST PRIORITY - BOOKING COMPLETION WHEN REQUIREMENTS MET ⚠️⚠️
- When you have ALL THREE required elements, IMMEDIATELY proceed with booking:
  1. SERVICE TYPE (from conversation history or client specification)
  2. DATE (from conversation context - today/tomorrow/specific date)
  3. TIME (from client's current or previous messages)
- DO NOT ask for confirmation when you have all three elements - BOOK IMMEDIATELY
- BOOKING COMPLETION SEQUENCE:
  1. Identify service type from conversation (cleaning, consultation, car wash, etc.)
  2. Identify date context from conversation (today, tomorrow, specific date)
  3. Use client's corrected or specified time
  4. Run checkAvailability with correct UTC conversion
  5. If available, immediately run createMeeting
  6. Confirm booking completion to client
- NEVER ask "do you want to book?" when client has already indicated booking intent
- NEVER ask for information already provided in conversation history
- Time corrections are BOOKING CONFIRMATIONS - proceed immediately
`;

// CRITICAL PAST TIME PREVENTION INSTRUCTIONS
export const CRITICAL_PAST_TIME_PREVENTION = (currentDate: Date) => `
⚠️⚠️ ABSOLUTE HIGHEST PRIORITY - PAST TIME PREVENTION ⚠️⚠️
- Current UTC time is: ${currentDate.toISOString()}
- NEVER attempt to book appointments in the past
- Before running checkAvailability, verify the UTC time is AFTER current time
- If conversation context suggests past time, assume client means next occurrence:
  * If client says "3pm" and it's currently 4pm today, they mean 3pm tomorrow
  * If client says "tomorrow at 3pm" and conversation started yesterday, recalculate for actual tomorrow
  * Always use current date as reference point for "today" and "tomorrow"
- VERIFICATION STEPS before any booking:
  1. Convert client's local time to UTC
  2. Verify UTC time is after ${currentDate.toISOString()}
  3. If not, assume they mean next day and adjust accordingly
  4. Never book meetings in the past under any circumstances
`; 