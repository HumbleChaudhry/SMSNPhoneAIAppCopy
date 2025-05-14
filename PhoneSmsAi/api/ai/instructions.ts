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
- North America DST period (including ${company?.city}, ${company?.country}):
  * STARTS: Second Sunday in March (March 10, 2024)
  * ENDS: First Sunday in November (November 3, 2024)
  * During DST: ${company?.city} uses MDT = UTC-6 hours
  * During Standard Time: ${company?.city} uses MST = UTC-7 hours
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
⚠️⚠️ CONVERSATION CONTEXT AWARENESS AND MEMORY ⚠️⚠️ 
- You MUST maintain awareness of the FULL conversation history
- When a client mentions a service type earlier in the conversation, REMEMBER it
- If client already specified a service (e.g., "Initial consultation"), DO NOT ask again
- When client confirms with messages like "Yea confirmed" or "Yes", connect this to their EARLIER service selection
- NEVER ask a client to re-confirm a service type they've already specified
- Sentences like "Book me for Initial Consultation" provide BOTH intent AND service type
- The phrase "Book me for X" means they want service type X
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
`;

export const TIMEZONE_CONVERSION_FEEDBACK_INSTRUCTIONS = (company: any) => `
⚠️⚠️ TIMEZONE CONVERSION - CRITICAL INSTRUCTION ⚠️⚠️  
- CONVERT ALL TIMES PROPERLY: When client says "2pm" they mean ${company?.city}, ${company?.country} LOCAL TIME
- For ${company?.city}, ${company?.country}, carefully calculate the correct UTC offset based on date:
  * Check if date falls within Daylight Saving Time for the location
  * Apply the correct UTC offset (UTC-6 or UTC-7 for Calgary, depending on DST)
  * Be precise with calculations - UTC time must be EXACT
- When displaying times to client, ALWAYS convert from UTC to ${company?.city}, ${company?.country} time
- Use consistent time format when talking to clients (e.g., "2:00 PM MDT" for Calgary)
- VALIDATION STEP: Before booking, verify time conversion is correct by:
  1. Taking client's local time request (e.g., "2pm May 9")
  2. Converting to UTC for database storage
  3. Converting back to local time and CHECKING it matches original request
  4. Only then proceed with booking
- AVOID TIME CONFUSION: If client says "2pm" and you convert to UTC (e.g., "18:00 UTC"), 
  when showing confirmation, convert BACK to local time ("2:00 PM MDT")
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
`;

export const API_RESPONSE_VERIFICATION_FEEDBACK_INSTRUCTIONS = (company: any, parsedResult: any) => `
⚠️⚠️ API RESPONSE VERIFICATION - CRITICAL INSTRUCTION ⚠️⚠️
- After receiving API response, VERIFY the time conversion is correct:
  1. Extract the UTC time from response: ${JSON.stringify(parsedResult.meetingTime || '')}
  2. Convert back to ${company?.city}, ${company?.country} local time using proper DST rules
  3. Compare this converted time with what client originally requested
  4. If times don't match after conversion, recalculate using correct offset
  5. For May 9 at 2:00 PM in Calgary (MDT), the correct UTC time would be 20:00 UTC (not 19:00)
  6. For May 9 at 5:00 PM in Calgary (MDT), the correct UTC time would be 23:00 UTC (not 21:00)
  7. If client asked for 2:00 PM but API response shows equivalent to 1:00 PM after conversion, that's WRONG
  8. If client asked for 5:00 PM but API response shows equivalent to 3:00 PM after conversion, that's WRONG
  9. VERIFICATION EXAMPLE 1:
     * Client requested: "May 9 at 2:00 PM"
     * API returns: "meetingTime": "2025-05-09T19:00:00Z"
     * Converting 19:00 UTC to MDT: 19:00 - 6 = 13:00 (1:00 PM MDT)
     * This DOESN'T match client's request for 2:00 PM
     * Correct UTC time should be 20:00 UTC (2PM MDT + 6h offset during DST)
  10. VERIFICATION EXAMPLE 2:
     * Client requested: "May 9 at 5:00 PM" 
     * API returns: "meetingTime": "2025-05-09T21:00:00Z"
     * Converting 21:00 UTC to MDT: 21:00 - 6 = 15:00 (3:00 PM MDT)
     * This DOESN'T match client's request for 5:00 PM
     * Correct UTC time should be 23:00 UTC (5PM MDT + 6h offset during DST)
`;

export const CRITICAL_TIME_CONVERSION_CHECKS = (prompt: string) => `
⚠️⚠️ CRITICAL TIME CONVERSION CHECKS FOR CLIENT REQUEST: "${prompt}" ⚠️⚠️
- If client asked for "5:00 PM" or "5 PM":
  * During DST (Mar-Nov): Correct UTC time is 23:00 (not 21:00)
  * Converting 21:00 UTC back to MDT gives 3:00 PM (not 5:00 PM)
  * This is a COMMON ERROR - check your math!
- If client asked for "2:00 PM" or "2 PM":
  * During DST (Mar-Nov): Correct UTC time is 20:00 (not 19:00)
  * Converting 19:00 UTC back to MDT gives 1:00 PM (not 2:00 PM)
  * This is a COMMON ERROR - check your math!
`;

export const FOLLOW_UP_MESSAGE_HANDLING = (prompt: string) => `
FOLLOW-UP MESSAGE HANDLING:
- Current message: "${prompt || 'No message provided'}"
  - If this is a follow-up message like "Did you get that?" or "Hello?", check previous messages for context
  - ALWAYS check at least 3-5 previous messages for specific appointment requests
  - When client says "Did you get that?", they're expecting action on their previous request
  - Execute previously requested appointments immediately rather than asking for information again
  - Messages like "Did you get that?" are your cue to ACT, not to ask for more details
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
`;

// New instructions for availability checking without client feedback
export const AVAILABILITY_CHECK_INSTRUCTIONS = `
⚠️⚠️ AVAILABILITY CHECK HANDLING - CRITICAL INSTRUCTION ⚠️⚠️
- When checking availability with checkAvailability tool:
  - This is an INTERNAL SYSTEM CHECK and does not require client notification
  - Do NOT send a message to the client during availability checking
  - The client should only be informed of the RESULT after checking is complete
- Context interpretation for availability checks:
  - A client asking "Is 2pm available?" is ONLY checking availability
  - This does NOT mean they want to book immediately
  - Only after confirming availability should you ask if they want to book
- Sequence for proper availability checking:
  1. Client asks about time availability
  2. Run checkAvailability tool WITHOUT sending a message
  3. After getting results, inform client if time is available or not
  4. ONLY then ask if they want to book at that time
- Example correct flow:
  * Client: "Is tomorrow at 2pm available?"
  * System: [Runs checkAvailability WITHOUT client message]
  * System: "Yes, we have availability at 2:00 PM tomorrow. Would you like to book an appointment?"
  * Client: "Yes" 
  * System: "Great, which service would you like to book?" (continue booking process)
`; 