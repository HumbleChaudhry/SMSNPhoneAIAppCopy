import { supabase } from '../../lib/supabase';
import { parseISO, format, addDays, isAfter, isBefore, isValid, parse, setHours, setMinutes } from 'date-fns';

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
      const companyId = await this.getCompanyIdForClient(request.clientId);
      
      if (!companyId) {
        return {
          available: false,
          message: "Couldn't find company information for this client."
        };
      }
      
      // Determine date range for availability check
      const startDate = request.desiredDate 
        ? this.parseDesiredDate(request.desiredDate) 
        : new Date(); // Today
        
      if (!startDate) {
        return {
          available: false,
          message: "Couldn't understand the requested date. Please provide a specific date or say 'tomorrow', 'next Monday', etc."
        };
      }
      
      // End date for availability search (7 days from start date if not specified)
      const endDate = addDays(startDate, 7);
      
      // Get default meeting duration if not specified
      let meetingDuration = request.duration || 30;
      
      // If a specific time is requested, get hours and minutes
      const requestedTime = request.desiredTime 
        ? this.parseDesiredTime(request.desiredTime) 
        : null;
        
      // Get available time slots
      const availableSlots = await this.getAvailableTimeSlots(
        companyId,
        startDate,
        endDate,
        meetingDuration
      );
      
      if (availableSlots.length === 0) {
        return {
          available: false,
          message: `No available time slots found from ${format(startDate, 'EEEE, MMMM d')} to ${format(endDate, 'EEEE, MMMM d')} for a ${meetingDuration}-minute meeting.`
        };
      }
      
      // If specific time requested, filter slots to match requested time
      let filteredSlots = availableSlots;
      
      if (requestedTime) {
        const { hours, minutes } = requestedTime;
        
        // Allow for a 2-hour window around the requested time
        const earliestTime = new Date();
        earliestTime.setHours(hours - 1, minutes, 0, 0);
        
        const latestTime = new Date();
        latestTime.setHours(hours + 1, minutes, 0, 0);
        
        filteredSlots = availableSlots.filter(slot => {
          const slotHours = slot.startTime.getHours();
          const slotMinutes = slot.startTime.getMinutes();
          
          const slotTime = new Date();
          slotTime.setHours(slotHours, slotMinutes, 0, 0);
          
          return slotTime >= earliestTime && slotTime <= latestTime;
        });
      }
      
      // Filter by specific date if requested
      if (request.desiredDate) {
        const specificDate = this.parseDesiredDate(request.desiredDate);
        
        if (specificDate) {
          filteredSlots = filteredSlots.filter(slot => 
            format(slot.date, 'yyyy-MM-dd') === format(specificDate, 'yyyy-MM-dd')
          );
        }
      }
      
      // Sort slots by date and time
      filteredSlots.sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
      
      // Limit to first 5 suggestions
      const suggestedSlots = filteredSlots.slice(0, 5);
      
      if (suggestedSlots.length === 0) {
        // If no slots match the specific time, return original slots
        return {
          available: true,
          suggestedSlots: availableSlots.slice(0, 5),
          message: `No slots available at the requested time, but here are other available times.`
        };
      }
      
      return {
        available: true,
        suggestedSlots,
        message: `Found ${suggestedSlots.length} available time slot(s) matching your request.`
      };
    } catch (error) {
      console.error('Error in checkAvailability:', error);
      return {
        available: false,
        message: "An error occurred while checking availability. Please try again later."
      };
    }
  }
  
  /**
   * Schedule a meeting through the AI assistant
   */
  static async scheduleMeeting(
    request: SchedulingRequest,
    chosenSlot: TimeSlot
  ): Promise<SchedulingResult> {
    try {
      // Check if client can schedule via AI
      const canSchedule = await this.canClientScheduleViaAI(request.clientId);
      
      if (!canSchedule) {
        return {
          success: false,
          message: "This client is not authorized to schedule meetings through the AI assistant."
        };
      }
      
      const companyId = await this.getCompanyIdForClient(request.clientId);
      
      if (!companyId) {
        return {
          success: false,
          message: "Couldn't find company information for this client."
        };
      }
      
      // Get default meeting type
      const { data: meetingTypes, error: typesError } = await supabase
        .from('meeting_types')
        .select('*')
        .eq('company_id', companyId)
        .order('duration', { ascending: true });
        
      if (typesError) {
        console.error('Error fetching meeting types:', typesError);
        return {
          success: false,
          message: "Failed to retrieve meeting types."
        };
      }
      
      // Find closest meeting type by duration
      const meetingDuration = request.duration || 30;
      const defaultType = meetingTypes.find(type => type.is_default);
      const closestType = meetingTypes.reduce((prev, curr) => {
        return Math.abs(curr.duration - meetingDuration) < Math.abs(prev.duration - meetingDuration)
          ? curr
          : prev;
      }, defaultType || meetingTypes[0]);
      
      // Get client name for meeting title
      const { data: clientData, error: clientError } = await supabase
        .from('clients')
        .select('name')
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
        
      // Create the meeting
      const { data: meetingData, error: meetingError } = await supabase
        .from('meetings')
        .insert({
          company_id: companyId,
          client_id: request.clientId,
          meeting_type_id: closestType.id,
          title: meetingTitle,
          description: request.purpose,
          meeting_time: chosenSlot.startTime.toISOString(),
          duration: closestType.duration,
          is_virtual: request.isVirtual !== undefined ? request.isVirtual : true,
          meeting_link: request.isVirtual !== false ? 'To be provided' : null,
          status: 'scheduled',
          created_by: 'ai'
        })
        .select()
        .single();
        
      if (meetingError) {
        console.error('Error creating meeting:', meetingError);
        return {
          success: false,
          message: "Failed to create the meeting. Please try again later."
        };
      }
      
      // Format nice response
      const meetingDate = format(new Date(meetingData.meeting_time), 'EEEE, MMMM d, yyyy');
      const meetingTime = format(new Date(meetingData.meeting_time), 'h:mm a');
      
      return {
        success: true,
        meetingId: meetingData.id,
        meetingTime: meetingData.meeting_time,
        meetingDuration: meetingData.duration,
        message: `Meeting scheduled for ${meetingDate} at ${meetingTime} (${meetingData.duration} minutes).`
      };
    } catch (error) {
      console.error('Error in scheduleMeeting:', error);
      return {
        success: false,
        message: "An error occurred while scheduling the meeting. Please try again later."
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

export default AISchedulingService; 