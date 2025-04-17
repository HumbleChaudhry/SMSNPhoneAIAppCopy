import { supabase } from '../../lib/supabase';
import { parseISO, format, addDays, isAfter, isBefore, isValid, parse, setHours, setMinutes } from 'date-fns';
import { 
  SchedulingAdapterService, 
  SchedulingParams
} from './SchedulingAdapterService';

// Check if we're in a Node.js environment (server-side)
const isNodeEnvironment = typeof window === 'undefined';

// Types
interface SchedulingRequest {
  clientId: string;
  desiredDate?: string;       // Optional: "tomorrow", "next Monday", exact date "2023-07-15"
  desiredTime?: string;       // Optional: "morning", "afternoon", "3pm", etc.
  duration?: number;          // Optional: duration in minutes (default 30)
  purpose?: string;           // Optional: what the meeting is about
  isVirtual?: boolean;        // Optional: virtual or in-person (default true)
}

interface TimeSlot {
  date: Date;
  startTime: Date;
  endTime: Date;
}

interface AvailabilityResult {
  available: boolean;
  suggestedSlots?: TimeSlot[];
  message: string;
}

interface SchedulingResult {
  success: boolean;
  meetingId?: string;
  meetingTime?: string;
  meetingDuration?: number;
  message: string;
}

// Create a mock service for server-side use to avoid React Native dependencies
const mockService = {
  canClientScheduleViaAI: async () => false,
  checkAvailability: async () => ({ available: false, message: 'Not available in server context' }),
  scheduleMeeting: async () => ({ success: false, message: 'Not available in server context' }),
  handleSchedulingRequest: async () => 'Scheduling is not available in server context',
  isSchedulingRequest: () => false
};

// Create the real service for client-side use
export class AISchedulingService {
  /**
   * Check if a client is allowed to schedule via AI
   */
  static async canClientScheduleViaAI(clientId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('clients')
        .select('allow_ai_scheduling')
        .eq('id', clientId)
        .single();
        
      if (error) {
        console.error('Error checking AI scheduling permission:', error);
        return false;
      }
      
      return data?.allow_ai_scheduling || false;
    } catch (error) {
      console.error('Error in canClientScheduleViaAI:', error);
      return false;
    }
  }
  
  /**
   * Get company ID for a client
   */
  private static async getCompanyIdForClient(clientId: string): Promise<string | null> {
    try {
      const { data, error } = await supabase
        .from('clients')
        .select('company_id')
        .eq('id', clientId)
        .single();
        
      if (error) {
        console.error('Error getting company ID for client:', error);
        return null;
      }
      
      return data?.company_id || null;
    } catch (error) {
      console.error('Error in getCompanyIdForClient:', error);
      return null;
    }
  }
  
  /**
   * Parse a date string into a Date object
   */
  private static parseDesiredDate(dateString?: string): Date | null {
    if (!dateString) return null;
    
    const today = new Date();
    const lowercaseDate = dateString.toLowerCase();
    
    if (lowercaseDate === 'today') {
      return today;
    }
    
    if (lowercaseDate === 'tomorrow') {
      return addDays(today, 1);
    }
    
    if (lowercaseDate.startsWith('next')) {
      const dayOfWeek = lowercaseDate.split(' ')[1];
      const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const targetDay = days.indexOf(dayOfWeek.toLowerCase());
      
      if (targetDay !== -1) {
        const currentDay = today.getDay();
        const daysToAdd = (targetDay + 7 - currentDay) % 7 || 7; // If it's the same day, add 7
        return addDays(today, daysToAdd);
      }
    }
    
    // Try to parse as ISO format (yyyy-MM-dd)
    try {
      const parsedDate = parseISO(dateString);
      if (isValid(parsedDate)) {
        return parsedDate;
      }
    } catch (e) {
      // Ignore parse errors
    }
    
    // Try to parse as other common formats
    const commonFormats = ['MM/dd/yyyy', 'M/d/yyyy', 'dd/MM/yyyy', 'MMM d, yyyy'];
    
    for (const formatString of commonFormats) {
      try {
        const parsedDate = parse(dateString, formatString, new Date());
        if (isValid(parsedDate)) {
          return parsedDate;
        }
      } catch (e) {
        // Ignore parse errors
      }
    }
    
    return null;
  }
  
  /**
   * Parse a time string into hours and minutes
   */
  private static parseDesiredTime(timeString?: string): { hours: number, minutes: number } | null {
    if (!timeString) return null;
    
    const lowercaseTime = timeString.toLowerCase();
    
    // Handle general time of day
    if (lowercaseTime === 'morning') {
      return { hours: 9, minutes: 0 };
    }
    
    if (lowercaseTime === 'afternoon') {
      return { hours: 14, minutes: 0 };
    }
    
    if (lowercaseTime === 'evening') {
      return { hours: 18, minutes: 0 };
    }
    
    // Handle specific times like "3pm", "15:30", etc.
    // First, try 24-hour format (HH:mm)
    const hour24Regex = /^(\d{1,2}):(\d{2})$/;
    const hour24Match = lowercaseTime.match(hour24Regex);
    
    if (hour24Match) {
      const hours = parseInt(hour24Match[1], 10);
      const minutes = parseInt(hour24Match[2], 10);
      
      if (hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60) {
        return { hours, minutes };
      }
    }
    
    // Try 12-hour format with am/pm
    const hour12Regex = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/;
    const hour12Match = lowercaseTime.match(hour12Regex);
    
    if (hour12Match) {
      let hours = parseInt(hour12Match[1], 10);
      const minutes = hour12Match[2] ? parseInt(hour12Match[2], 10) : 0;
      const meridiem = hour12Match[3];
      
      if (hours > 0 && hours <= 12 && minutes >= 0 && minutes < 60) {
        if (meridiem === 'pm' && hours < 12) {
          hours += 12;
        } else if (meridiem === 'am' && hours === 12) {
          hours = 0;
        }
        
        return { hours, minutes };
      }
    }
    
    // Try just a number, assuming it's an hour
    const hourOnlyRegex = /^(\d{1,2})\s*(am|pm)?$/;
    const hourOnlyMatch = lowercaseTime.match(hourOnlyRegex);
    
    if (hourOnlyMatch) {
      let hours = parseInt(hourOnlyMatch[1], 10);
      const meridiem = hourOnlyMatch[2];
      
      if (hours >= 0 && hours <= 12) {
        if (meridiem === 'pm' && hours < 12) {
          hours += 12;
        } else if (meridiem === 'am' && hours === 12) {
          hours = 0;
        } else if (!meridiem && hours < 12) {
          // Default to PM for hours less than 12 with no meridiem specified
          hours += 12;
        }
        
        return { hours, minutes: 0 };
      }
    }
    
    return null;
  }
  
  /**
   * Get available meeting slots for a given date range
   */
  private static async getAvailableTimeSlots(
    companyId: string,
    startDate: Date,
    endDate: Date,
    duration: number
  ): Promise<TimeSlot[]> {
    try {
      // 1. Get regular availability slots
      const { data: availabilityData, error: availabilityError } = await supabase
        .from('availability')
        .select('*')
        .eq('company_id', companyId);
        
      if (availabilityError) {
        console.error('Error fetching availability:', availabilityError);
        return [];
      }
      
      // 2. Get unavailable dates
      const { data: unavailableDatesData, error: unavailableDatesError } = await supabase
        .from('unavailable_dates')
        .select('*')
        .eq('company_id', companyId)
        .gte('date', format(startDate, 'yyyy-MM-dd'))
        .lte('date', format(endDate, 'yyyy-MM-dd'));
        
      if (unavailableDatesError) {
        console.error('Error fetching unavailable dates:', unavailableDatesError);
        return [];
      }
      
      // Create a set of unavailable dates for quick lookup
      const unavailableDatesSet = new Set(
        unavailableDatesData.map(d => d.date)
      );
      
      // 3. Get existing meetings
      const { data: meetingsData, error: meetingsError } = await supabase
        .from('meetings')
        .select('meeting_time, duration')
        .eq('company_id', companyId)
        .eq('status', 'scheduled')
        .gte('meeting_time', startDate.toISOString())
        .lte('meeting_time', endDate.toISOString());
        
      if (meetingsError) {
        console.error('Error fetching meetings:', meetingsError);
        return [];
      }
      
      // Map meetings to their times for collision detection
      const existingMeetings = meetingsData.map(meeting => ({
        startTime: new Date(meeting.meeting_time),
        endTime: new Date(new Date(meeting.meeting_time).getTime() + meeting.duration * 60000)
      }));
      
      // Generate all days in the date range
      const allDates = [];
      let currentDate = new Date(startDate);
      
      while (isBefore(currentDate, endDate) || format(currentDate, 'yyyy-MM-dd') === format(endDate, 'yyyy-MM-dd')) {
        allDates.push(new Date(currentDate));
        currentDate.setDate(currentDate.getDate() + 1);
      }
      
      // Filter out unavailable dates
      const availableDates = allDates.filter(date => 
        !unavailableDatesSet.has(format(date, 'yyyy-MM-dd'))
      );
      
      // For each available date, get time slots based on availability
      const availableSlots: TimeSlot[] = [];
      
      for (const date of availableDates) {
        const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, etc.
        
        // Get availability for this day of the week
        const dayAvailability = availabilityData.filter(a => a.day_of_week === dayOfWeek);
        
        // For each availability slot, create time slots with the specified duration
        for (const slot of dayAvailability) {
          const startTimeParts = slot.start_time.split(':');
          const endTimeParts = slot.end_time.split(':');
          
          const slotStartTime = new Date(date);
          slotStartTime.setHours(
            parseInt(startTimeParts[0], 10),
            parseInt(startTimeParts[1], 10),
            0,
            0
          );
          
          const slotEndTime = new Date(date);
          slotEndTime.setHours(
            parseInt(endTimeParts[0], 10),
            parseInt(endTimeParts[1], 10),
            0,
            0
          );
          
          // Create time slots with the specified duration (in minutes)
          const slotDurationMs = duration * 60 * 1000;
          let currentSlotStart = new Date(slotStartTime);
          
          while (currentSlotStart.getTime() + slotDurationMs <= slotEndTime.getTime()) {
            const currentSlotEnd = new Date(currentSlotStart.getTime() + slotDurationMs);
            
            // Check if this slot overlaps with any existing meetings
            const overlapsWithMeeting = existingMeetings.some(meeting => 
              (currentSlotStart >= meeting.startTime && currentSlotStart < meeting.endTime) ||
              (currentSlotEnd > meeting.startTime && currentSlotEnd <= meeting.endTime) ||
              (currentSlotStart <= meeting.startTime && currentSlotEnd >= meeting.endTime)
            );
            
            if (!overlapsWithMeeting) {
              availableSlots.push({
                date: new Date(date),
                startTime: new Date(currentSlotStart),
                endTime: new Date(currentSlotEnd)
              });
            }
            
            // Move to next slot
            currentSlotStart = new Date(currentSlotStart.getTime() + 30 * 60 * 1000); // 30-minute increments
          }
        }
      }
      
      return availableSlots;
    } catch (error) {
      console.error('Error in getAvailableTimeSlots:', error);
      return [];
    }
  }
  
  /**
   * Check availability for a scheduling request
   */
  static async checkAvailability(request: SchedulingRequest): Promise<AvailabilityResult> {
    try {
      // Get company ID for the client
      const companyId = await this.getCompanyIdForClient(request.clientId);
      
      if (!companyId) {
        return {
          available: false,
          message: "Client not found or not associated with a company."
        };
      }
      
      // Parse desired date and time
      const parsedDate = this.parseDesiredDate(request.desiredDate);
      const parsedTime = this.parseDesiredTime(request.desiredTime);
      
      // Default to now + 24 hours if no date/time provided
      const now = new Date();
      const defaultDate = addDays(now, 1);
      const startDate = parsedDate || defaultDate;
      
      // Set time on the date if provided
      let startTime: Date;
      if (parsedTime) {
        startTime = new Date(startDate);
        startTime.setHours(parsedTime.hours, parsedTime.minutes, 0, 0);
      } else {
        // Default time is 9:00 AM on the target date
        startTime = new Date(startDate);
        startTime.setHours(9, 0, 0, 0);
      }
      
      // Ensure we're not scheduling in the past
      if (isBefore(startTime, now)) {
        if (parsedTime) {
          // If specific time was provided, try next day at same time
          startTime = addDays(startTime, 1);
        } else {
          // Otherwise use a time in the future
          startTime = addDays(now, 1);
          startTime.setHours(9, 0, 0, 0);
        }
      }
      
      // Calculate end time based on duration
      const duration = request.duration || 30; // Default to 30 minutes
      const endTime = new Date(startTime.getTime() + duration * 60000);
      
      // Use the SchedulingAdapterService to check availability
      const adapterResult = await SchedulingAdapterService.checkAvailability(
        companyId,
        startTime,
        endTime,
        duration
      );
      
      // Convert adapter result to our result format
      return {
        available: adapterResult.available,
        message: adapterResult.message,
        suggestedSlots: adapterResult.suggestedSlots ? 
          adapterResult.suggestedSlots.map(slot => ({
            date: new Date(slot.startTime),
            startTime: slot.startTime,
            endTime: slot.endTime
          })) : undefined
      };
    } catch (error) {
      console.error('Error in checkAvailability:', error);
      return {
        available: false,
        message: "An error occurred while checking availability."
      };
    }
  }
  
  /**
   * Schedule a meeting
   */
  static async scheduleMeeting(
    request: SchedulingRequest,
    chosenSlot: TimeSlot
  ): Promise<SchedulingResult> {
    try {
      // Get company ID for the client
      const companyId = await this.getCompanyIdForClient(request.clientId);
      
      if (!companyId) {
        return {
          success: false,
          message: "Client not found or not associated with a company."
        };
      }
      
      // Get meeting type that closest matches the requested duration
      const duration = request.duration || 30; // Default to 30 minutes
      
      const { data: meetingTypes, error: typeError } = await supabase
        .from('meeting_types')
        .select('*')
        .eq('company_id', companyId);
        
      if (typeError) {
        console.error('Error fetching meeting types:', typeError);
        return {
          success: false,
          message: "Failed to retrieve meeting types."
        };
      }
      
      // Find meeting type with closest duration
      const closestType = meetingTypes.reduce((prev, curr) => {
        const prevDiff = Math.abs((prev.duration || 30) - duration);
        const currDiff = Math.abs((curr.duration || 30) - duration);
        return currDiff < prevDiff ? curr : prev;
      }, meetingTypes[0] || { id: null, duration: 30 });
      
      if (!closestType.id) {
        console.error('No meeting types found for company:', companyId);
        return {
          success: false,
          message: "No meeting types configured."
        };
      }
      
      // Get client info
      const { data: clientData, error: clientError } = await supabase
        .from('clients')
        .select('name, email, phone')
        .eq('id', request.clientId)
        .single();
        
      if (clientError) {
        console.error('Error fetching client data:', clientError);
        return {
          success: false,
          message: "Failed to retrieve client information."
        };
      }
      
      // Create meeting title
      const meetingTitle = request.purpose 
        ? `Meeting with ${clientData.name}: ${request.purpose}`
        : `Meeting with ${clientData.name}`;
        
      // Use the SchedulingAdapterService to schedule the meeting
      const adapterResult = await SchedulingAdapterService.scheduleMeeting({
        clientId: request.clientId,
        clientName: clientData.name,
        clientEmail: clientData.email,
        clientPhone: clientData.phone,
        companyId: companyId,
        meetingTypeId: closestType.id,
        startTime: chosenSlot.startTime,
        duration: closestType.duration,
          title: meetingTitle,
          description: request.purpose,
        isVirtual: request.isVirtual !== undefined ? request.isVirtual : true,
        location: request.isVirtual === false ? 'On-site' : undefined
      });
      
      // Convert adapter result to our result format
      return {
        success: adapterResult.success,
        meetingId: adapterResult.meetingId,
        meetingTime: adapterResult.meetingTime,
        meetingDuration: adapterResult.meetingDuration,
        message: adapterResult.message
      };
    } catch (error) {
      console.error('Error in scheduleMeeting:', error);
      return {
        success: false,
        message: "An error occurred while scheduling the meeting."
      };
    }
  }
  
  /**
   * Handle a natural language scheduling request from the AI assistant
   */
  static async handleSchedulingRequest(
    clientId: string,
    requestText: string
  ): Promise<string> {
    try {
      // 1. First check if the client can schedule via AI
      const canSchedule = await this.canClientScheduleViaAI(clientId);
      
      if (!canSchedule) {
        return "I'm sorry, but scheduling is not enabled for your account. Please contact the business directly to schedule a meeting.";
      }
      
      // 2. Parse the request text to identify key scheduling parameters
      
      // Check for date mentions
      const datePatterns = [
        /\b(?:today|tomorrow)\b/i,
        /\bnext\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
        /\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}(?:st|nd|rd|th)?\b/i,
        /\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/,
        /\b\d{4}-\d{2}-\d{2}\b/
      ];
      
      let desiredDate: string | undefined;
      
      for (const pattern of datePatterns) {
        const match = requestText.match(pattern);
        if (match) {
          desiredDate = match[0];
          break;
        }
      }
      
      // Check for time mentions
      const timePatterns = [
        /\b(?:morning|afternoon|evening)\b/i,
        /\b\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/i,
        /\b(?:at|around)\s+\d{1,2}(?::\d{2})?\b/i
      ];
      
      let desiredTime: string | undefined;
      
      for (const pattern of timePatterns) {
        const match = requestText.match(pattern);
        if (match) {
          desiredTime = match[0].replace(/^(?:at|around)\s+/, '');
          break;
        }
      }
      
      // Check for duration mentions
      const durationPattern = /\b(\d{1,3})\s*(?:min(?:ute)?s?|hour(?:s)?)\b/i;
      const durationMatch = requestText.match(durationPattern);
      let duration: number | undefined;
      
      if (durationMatch) {
        const durationValue = parseInt(durationMatch[1], 10);
        const isHours = durationMatch[0].toLowerCase().includes('hour');
        
        if (isHours) {
          duration = durationValue * 60; // Convert hours to minutes
        } else {
          duration = durationValue;
        }
      }
      
      // Check for purpose/topic
      const purposePatterns = [
        /\b(?:about|regarding|for|to discuss)\s+(.+?)(?:\.|$)/i,
        /\btopic(?:\s+is|\s+will\s+be)?\s+(.+?)(?:\.|$)/i
      ];
      
      let purpose: string | undefined;
      
      for (const pattern of purposePatterns) {
        const match = requestText.match(pattern);
        if (match && match[1]) {
          purpose = match[1].trim();
          break;
        }
      }
      
      // Check for mention of virtual vs in-person
      const isVirtual = !(/\bin[\s-]person\b/i.test(requestText));
      
      // Create the scheduling request
      const request: SchedulingRequest = {
        clientId,
        desiredDate,
        desiredTime,
        duration,
        purpose,
        isVirtual
      };
      
      // Check availability
      const availabilityResult = await this.checkAvailability(request);
      
      if (!availabilityResult.available || !availabilityResult.suggestedSlots || availabilityResult.suggestedSlots.length === 0) {
        return `I'd be happy to help you schedule a meeting, but ${availabilityResult.message} Please try different dates or times.`;
      }
      
      // For now, automatically choose the first available slot
      const chosenSlot = availabilityResult.suggestedSlots[0];
      
      // Schedule the meeting
      const schedulingResult = await this.scheduleMeeting(request, chosenSlot);
      
      if (!schedulingResult.success) {
        return `I encountered an issue while scheduling your meeting: ${schedulingResult.message} Please try again or contact the business directly.`;
      }
      
      // Success response
      const meetingDate = format(new Date(schedulingResult.meetingTime!), 'EEEE, MMMM d, yyyy');
      const meetingTime = format(new Date(schedulingResult.meetingTime!), 'h:mm a');
      
      return `Great! I've scheduled a ${schedulingResult.meetingDuration}-minute meeting for you on ${meetingDate} at ${meetingTime}. You'll receive a confirmation shortly. Is there anything else you need assistance with?`;
    } catch (error) {
      console.error('Error in handleSchedulingRequest:', error);
      return "I'm sorry, but I encountered an error while processing your scheduling request. Please try again with a simpler request or contact the business directly.";
    }
  }
  
  /**
   * Detect if a message is a scheduling request
   */
  static isSchedulingRequest(message: string): boolean {
    const schedulingKeywords = [
      /\bschedule\s+(?:a|an)?\s+(?:meeting|appointment|call|session)\b/i,
      /\bbook\s+(?:a|an)?\s+(?:meeting|appointment|call|session)\b/i,
      /\bset\s+up\s+(?:a|an)?\s+(?:meeting|appointment|call|session)\b/i,
      /\bmake\s+(?:a|an)?\s+(?:appointment|meeting|reservation)\b/i,
      /\bwant\s+to\s+(?:meet|talk|speak)\b/i,
      /\bwhen\s+(?:are\s+you|(?:is|are)\s+(?:someone|they))\s+available\b/i,
      /\bavailability\s+for\s+(?:a|an)?\s+(?:meeting|appointment|call)\b/i
    ];
    
    return schedulingKeywords.some(pattern => pattern.test(message));
  }
}

// Export the appropriate service based on environment
export default isNodeEnvironment ? mockService : AISchedulingService; 