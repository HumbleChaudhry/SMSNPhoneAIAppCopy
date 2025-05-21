// Temporarily disable type checking for MCP SDK imports
// @ts-ignore
const { McpServer, ResourceTemplate } = require('@modelcontextprotocol/sdk/dist/cjs/server/mcp');
import { z } from "zod";
import { supabase } from "../../lib/supabase-api";
import { DateTime } from 'luxon';
import { getTimezoneFromLocation, convertToUTC, formatTimeInTimezone, convertToTimezone } from "../../src/utils/timezones";

// Add type for McpServer
type McpServerType = typeof McpServer;

// Add type for uri parameter
interface UriParams {
  uri: string;
}

// Define schemas for meeting-related data
const MeetingTypeSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  duration: z.number(),
  color: z.string(),
  description: z.string().optional(),
});

const MeetingSchema = z.object({
  id: z.string().uuid(),
  company_id: z.string().uuid(),
  client_id: z.string().uuid(),
  meeting_type_id: z.string().uuid(),
  title: z.string(),
  meeting_time: z.string(), // ISO string
  duration: z.number(),
  status: z.enum(['scheduled', 'completed', 'cancelled', 'no_show']),
  location: z.string().optional(),
  is_virtual: z.boolean().default(false),
  meeting_link: z.string().optional(),
  notes: z.string().optional(),
  created_by: z.string().default('ai'),
});

// Define types based on schemas
type MeetingType = z.infer<typeof MeetingTypeSchema>;
type Meeting = z.infer<typeof MeetingSchema>;

// Define tool handlers
const toolHandlers = {
  checkAvailability: async (params: CheckAvailabilityParams, extra: any) => {
    try {
      const availability = await checkAvailability(params);
      
      // Get meeting types for the company
      const { data: meetingTypes } = await supabase
        .from('meeting_types')
        .select('*')
        .eq('company_id', params.companyId);

      // Find car wash service type
      const carWashType = meetingTypes?.find(type => 
        type.name.toLowerCase().includes('wash') || 
        type.name.toLowerCase().includes('car wash')
      );

      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            ...availability,
            meetingTime: params.meetingTime, // Pass through the original UTC meeting time
            meetingTypes,
            suggestedType: carWashType
          })
        }]
      };
    } catch (error) {
      console.error('Error checking availability:', error);
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            success: false,
            message: "Sorry, I couldn't check the availability. Please try again."
          })
        }],
        isError: true
      };
    }
  },

  checkDailyAvailability: async (params: CheckDailyAvailabilityParams, extra: any) => {
    try {
      // Get company data for timezone using the security definer function
      const { data: companyData, error: companyError } = await supabase
        .rpc('find_company_by_id', { company_id_param: params.companyId })
        .single();
      
      if (companyError || !companyData) {
        console.error('Error fetching company with security definer:', companyError);
        throw new Error('Company not found');
      }
      
      // Cast companyData to the expected type to satisfy TypeScript
      const typedCompanyData = companyData as {
        id: string;
        name: string;
        city: string;
        country: string;
        business_hours: any;
      };
      
      console.log('✅ Using security definer to find company:', { id: typedCompanyData.id, name: typedCompanyData.name });
      
      // Get timezone using our utility
      const timezone = getTimezoneFromLocation(
        typedCompanyData?.city || "", 
        typedCompanyData?.country || ""
      );
      
      // Parse the date parameter
      let targetDate: DateTime;
      
      if (params.date) {
        // Try to parse the date string
        targetDate = DateTime.fromISO(params.date, { zone: timezone });
        if (!targetDate.isValid) {
          throw new Error('Invalid date format');
        }
      } else {
        // Default to today in company's timezone
        targetDate = DateTime.now().setZone(timezone);
      }
      
      // Reset the time to midnight to get the start of the day
      const startOfDay = targetDate.startOf('day');
      const endOfDay = targetDate.endOf('day');
      
      // Convert to UTC for database queries
      const startOfDayUTC = startOfDay.toUTC().toISO();
      const endOfDayUTC = endOfDay.toUTC().toISO();
      
      // Get business hours for the day of week
      const dayOfWeek = startOfDay.weekdayLong?.toLowerCase() || 'monday';
      const businessHours = typedCompanyData.business_hours && 
                            typeof typedCompanyData.business_hours === 'object' ? 
                            typedCompanyData.business_hours[dayOfWeek] : null;
      
      // Default hours if not specified
      let openTime = '09:00';
      let closeTime = '17:00';
      let isClosed = false;
      
      if (businessHours) {
        openTime = businessHours.open || openTime;
        closeTime = businessHours.close || closeTime;
        isClosed = businessHours.closed || businessHours.is_closed || false;
      }
      
      // If the business is closed on this day, return early
      if (isClosed) {
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              success: true,
              date: targetDate.toISODate(),
              formattedDate: targetDate.toFormat('EEEE, MMMM d'),
              isClosed: true,
              availableSlots: [],
              message: `We're closed on ${targetDate.toFormat('EEEE')}s.`
            })
          }]
        };
      }
      
      // Create DateTime objects for open and close times
      const openDateTime = startOfDay.set({
        hour: parseInt(openTime.split(':')[0], 10),
        minute: parseInt(openTime.split(':')[1], 10)
      });
      
      const closeDateTime = startOfDay.set({
        hour: parseInt(closeTime.split(':')[0], 10),
        minute: parseInt(closeTime.split(':')[1], 10)
      });
      
      // Get all scheduled meetings for this day
      const { data: existingMeetings } = await supabase
        .from('meetings')
        .select('*')
        .eq('company_id', params.companyId)
        .eq('status', 'scheduled')
        .gte('meeting_time', startOfDayUTC)
        .lt('meeting_time', endOfDayUTC)
        .order('meeting_time', { ascending: true });
      
      // Default appointment duration (in minutes)
      const defaultDuration = params.duration || 60;
      
      // Generate time slots every defaultDuration minutes from open to close
      const timeSlots: Array<{
        time: string;
        formattedTime: string;
        available: boolean;
        utcTime: string;
      }> = [];
      
      let currentSlot = openDateTime;
      
      while (currentSlot <= closeDateTime.minus({ minutes: defaultDuration })) {
        // Convert this slot to UTC for comparison with database records
        const slotStartUTC = currentSlot.toUTC().toISO() || '';
        const slotEndUTC = currentSlot.plus({ minutes: defaultDuration }).toUTC().toISO() || '';
        
        // Check if this slot overlaps with any existing meetings
        const isConflicting = existingMeetings?.some(meeting => {
          const meetingStart = meeting.meeting_time;
          const meetingEnd = new Date(new Date(meetingStart).getTime() + (meeting.duration * 60000)).toISOString();
          
          return (
            (meetingStart >= slotStartUTC && meetingStart < slotEndUTC) ||
            (meetingEnd > slotStartUTC && meetingEnd <= slotEndUTC) ||
            (meetingStart <= slotStartUTC && meetingEnd >= slotEndUTC)
          );
        });
        
        // Add this time slot to our array
        timeSlots.push({
          time: currentSlot.toFormat('HH:mm'),
          formattedTime: currentSlot.toFormat('h:mm a'),
          available: !isConflicting,
          utcTime: slotStartUTC
        });
        
        // Move to the next slot
        currentSlot = currentSlot.plus({ minutes: defaultDuration });
      }
      
      // Filter to only available slots if requested
      const availableSlots = params.onlyAvailable ? 
        timeSlots.filter(slot => slot.available) : 
        timeSlots;
      
      // Get meeting types for the company using the same companyId
      let meetingTypes = [];
      try {
        const { data: meetingTypesData, error: meetingTypesError } = await supabase
          .from('meeting_types')
          .select('*')
          .eq('company_id', params.companyId);
        
        if (!meetingTypesError && meetingTypesData) {
          meetingTypes = meetingTypesData;
        } else {
          console.error('Error fetching meeting types:', meetingTypesError);
        }
      } catch (error) {
        console.error('Exception fetching meeting types:', error);
      }
      
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            success: true,
            date: targetDate.toISODate(),
            formattedDate: targetDate.toFormat('EEEE, MMMM d'),
            timezone: timezone,
            businessHours: {
              open: openTime,
              close: closeTime,
              formattedOpen: openDateTime.toFormat('h:mm a'),
              formattedClose: closeDateTime.toFormat('h:mm a')
            },
            isClosed: false,
            allSlots: timeSlots,
            availableSlots: availableSlots,
            meetingTypes: meetingTypes || [],
            defaultDuration: defaultDuration
          })
        }]
      };
    } catch (error) {
      console.error('Error checking daily availability:', error);
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            success: false,
            message: "Sorry, I couldn't check the availability for that day. Please try again."
          })
        }],
        isError: true
      };
    }
  },

  createMeeting: async (params: CreateMeetingParams, extra: any) => {
    try {
      // Ensure meetingTime is provided
      if (!params.meetingTime) {
        console.error('Invalid meeting time provided:', params.meetingTime);
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              success: false,
              message: "Sorry, I couldn't book your appointment. Please provide a valid date and time."
            })
          }],
          isError: true
        };
      }

      // TypeScript should now understand meetingTime is defined
      const meetingTime = params.meetingTime;
      
      // Validate meeting type ID
      if (!params.meetingTypeId || params.meetingTypeId === 'appropriate-id-from-meeting-types-list') {
        console.error('Invalid meeting type ID provided:', params.meetingTypeId);
        
        // First, try to find a meeting type from the name or description if provided
        let fallbackTypes = null;
        
        if (params.title) {
          // Search for meeting type by name similarity
          const { data: matchingTypes } = await supabase
            .from('meeting_types')
            .select('id, name, duration')
            .eq('company_id', params.companyId)
            .ilike('name', `%${params.title.replace(/\s+meeting$/i, '')}%`)
            .limit(1);
            
          if (matchingTypes && matchingTypes.length > 0) {
            console.log('Found meeting type by name similarity:', matchingTypes[0]);
            fallbackTypes = matchingTypes;
          }
        }
        
        // If no matching type found by name, get any available type
        if (!fallbackTypes) {
          const { data: anyTypes } = await supabase
            .from('meeting_types')
            .select('id, name, duration')
            .eq('company_id', params.companyId)
            .limit(1);
            
          fallbackTypes = anyTypes;
        }
        
        if (fallbackTypes && fallbackTypes.length > 0) {
          console.log('Using fallback meeting type:', fallbackTypes[0]);
          params.meetingTypeId = fallbackTypes[0].id;
          
          // If title is missing or generic, use the meeting type name
          if (!params.title || params.title === 'Appointment' || params.title === 'Meeting') {
            params.title = `${fallbackTypes[0].name} Appointment`;
          }
        } else {
          return {
            content: [{
              type: "text" as const,
              text: JSON.stringify({
                success: false,
                message: "Sorry, I couldn't find a suitable appointment type. Please specify what kind of service you'd like."
              })
            }],
            isError: true
          };
        }
      }

      // Check if the slot is available using a direct database query
      // instead of calling the checkAvailability function which could fail
      const availabilityMeetingDate = new Date(meetingTime);
      const startTimeISO = availabilityMeetingDate.toISOString();
      const endTime = new Date(availabilityMeetingDate.getTime() + (params.duration || 60) * 60000);
      const endTimeISO = endTime.toISOString();

      console.log(`Checking availability for time range: ${startTimeISO} to ${endTimeISO}`);

      // Check for overlapping meetings
      const { data: existingMeetings } = await supabase
        .from('meetings')
        .select('*')
        .eq('company_id', params.companyId)
        .eq('status', 'scheduled')
        .gte('meeting_time', startTimeISO)
        .lt('meeting_time', endTimeISO);

      if (existingMeetings && existingMeetings.length > 0) {
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              success: false,
              message: "Sorry, that time slot is no longer available. Would you like to check another time?"
            })
          }],
          isError: true
        };
      }

      // Get meeting type details
      const { data: meetingType, error: typeError } = await supabase
        .from('meeting_types')
        .select('name, duration')
        .eq('id', params.meetingTypeId)
        .single();

      if (typeError) {
        console.error('Error fetching meeting type:', typeError);
        // Try to find a default meeting type
        const { data: defaultType } = await supabase
          .from('meeting_types')
          .select('id, name, duration')
          .eq('company_id', params.companyId)
          .limit(1)
          .single();
        
        if (defaultType) {
          params.meetingTypeId = defaultType.id;
          params.title = defaultType.name;
        } else {
          return {
            content: [{
              type: "text" as const,
              text: JSON.stringify({
                success: false,
                message: "Sorry, I couldn't find any available service types. Please try again or contact us directly."
              })
            }],
            isError: true
          };
        }
      }

      // Get company data for timezone using security definer function
      const { data: companyData, error: companyError } = await supabase
        .rpc('find_company_by_id', { company_id_param: params.companyId })
        .single();
      
      if (companyError || !companyData) {
        console.error('Error fetching company with security definer in createMeeting:', companyError);
        throw new Error('Company not found');
      }
      
      console.log('✅ Using security definer to find company for createMeeting');
      
      // Cast companyData to the expected type to satisfy TypeScript
      const typedCompanyData = companyData as {
        id: string;
        name: string;
        city: string;
        country: string;
      };

      // Replace the manual timezone determination with our utility function
      const timezone = getTimezoneFromLocation(
        typedCompanyData?.city || "", 
        typedCompanyData?.country || ""
      );
      
      // Use the convertToUTC function from our utility
      const utcMeetingTime = convertToUTC(params.meetingTime, timezone);

      // Create the meeting (update meeting_time to use UTC time)
      const { data: meeting, error } = await supabase
        .from('meetings')
        .insert({
          company_id: params.companyId,
          client_id: params.clientId,
          meeting_type_id: params.meetingTypeId,
          title: params.title || `${meetingType?.name || 'Car Wash'} Appointment`,
          meeting_time: utcMeetingTime.toISOString(), // Use the converted UTC time
          duration: params.duration || (meetingType?.duration || 60),
          is_virtual: false,
          status: 'scheduled',
          notes: params.notes,
          created_by: 'ai',
          created_at: new Date().toISOString(), // Use UTC time directly
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating meeting:', error);
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              success: false,
              message: "Sorry, I ran into a technical issue booking your appointment. Let's try again - what time works for you?"
            })
          }],
          isError: true
        };
      }

      // Format the time in a human-readable way using proper timezone conversion
      console.log(`Converting meeting time from UTC (${meeting.meeting_time}) to local timezone (${timezone})`);
      
      // Use luxon directly for timezone conversion since we have it imported
      const localMeetingDateTime = DateTime.fromISO(meeting.meeting_time).setZone(timezone);
      
      // Get current date in the company's timezone for date context comparison
      const nowInCompanyTZ = DateTime.now().setZone(timezone);
      const tomorrowInCompanyTZ = nowInCompanyTZ.plus({ days: 1 });
      
      // Log the conversion for debugging purposes
      console.log(`UTC Time: ${meeting.meeting_time}`);
      console.log(`Local Time: ${localMeetingDateTime.toISO()}`);
      console.log(`Local Timezone: ${timezone}`);
      console.log(`Current Date in Company TZ: ${nowInCompanyTZ.toISODate()}`);
      console.log(`Meeting Date in Company TZ: ${localMeetingDateTime.toISODate()}`);
      
      // Format the time
      const timeString = localMeetingDateTime.toFormat('h:mm a');
      
      // Determine if this meeting is for "today" or "tomorrow" in company timezone
      let dateString = '';
      const isSameDay = localMeetingDateTime.hasSame(nowInCompanyTZ, 'day');
      const isTomorrow = localMeetingDateTime.hasSame(tomorrowInCompanyTZ, 'day');
      
      if (isSameDay) {
        dateString = 'today';
      } else if (isTomorrow) {
        dateString = 'tomorrow';
      } else {
        // For other dates, use full format
        dateString = localMeetingDateTime.toFormat('EEEE, MMMM d');
      }
      
      // Include timezone abbreviation for clarity
      const tzAbbr = localMeetingDateTime.toFormat('ZZZZ');
      const formattedTimeWithTZ = `${timeString} ${tzAbbr}`;
      
      console.log(`Formatted time with timezone: ${formattedTimeWithTZ}`);
      console.log(`Date context: ${dateString}`);

      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            success: true,
            meeting,
            formattedTime: formattedTimeWithTZ,
            formattedDate: dateString,
            serviceName: meetingType?.name || 'Car Wash',
            duration: meetingType?.duration || 60,
            meetingTime: meeting.meeting_time, // Include the raw UTC time
            isToday: isSameDay,
            isTomorrow: isTomorrow
          })
        }]
      };
    } catch (error) {
      console.error('Error creating meeting:', error);
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            success: false,
            message: "Sorry, I couldn't book your appointment. Please try again with a different time."
          })
        }],
        isError: true
      };
    }
  },
  
  cancelMeeting: async (params: CancelMeetingParams, extra: any) => {
    try {
      // Validate that meeting exists and belongs to the company
      const { data: meetingCheck, error: checkError } = await supabase
        .from('meetings')
        .select('*')
        .eq('id', params.meetingId)
        .eq('company_id', params.companyId)
        .single();

      if (checkError || !meetingCheck) {
        console.error('Meeting not found or does not belong to company:', checkError);
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              success: false,
              message: "Sorry, I couldn't find that appointment. Please check your appointment details and try again."
            })
          }],
          isError: true
        };
      }

      // Cancel the meeting by updating its status
      const { data: updatedMeeting, error } = await supabase
        .from('meetings')
        .update({
          status: 'cancelled',
          notes: params.notes ? `${meetingCheck.notes ? meetingCheck.notes + '\n\n' : ''}Cancellation note: ${params.notes}` : meetingCheck.notes,
          updated_at: new Date().toISOString()
        })
        .eq('id', params.meetingId)
        .select()
        .single();

      if (error) {
        console.error('Error cancelling meeting:', error);
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              success: false,
              message: "Sorry, I ran into a technical issue cancelling your appointment. Please try again later."
            })
          }],
          isError: true
        };
      }

      // Format the time in a human-readable way
      const meetingDate = new Date(updatedMeeting.meeting_time);
      const timeString = meetingDate.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      });
      const dateString = meetingDate.toLocaleDateString('en-US', { 
        weekday: 'long',
        month: 'long',
        day: 'numeric' 
      });

      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            success: true,
            meeting: updatedMeeting,
            formattedTime: timeString,
            formattedDate: dateString,
            message: "Your appointment has been successfully cancelled."
          })
        }]
      };
    } catch (error) {
      console.error('Error cancelling meeting:', error);
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            success: false,
            message: "Sorry, I couldn't cancel your appointment. Please try again later."
          })
        }],
        isError: true
      };
    }
  },

  editMeeting: async (params: EditMeetingParams, extra: any) => {
    try {
      // Validate that meeting exists and belongs to the company
      const { data: existingMeeting, error: checkError } = await supabase
        .from('meetings')
        .select('*, meeting_types(name, duration)')
        .eq('id', params.meetingId)
        .eq('company_id', params.companyId)
        .single();

      if (checkError || !existingMeeting) {
        console.error('Meeting not found or does not belong to company:', checkError);
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              success: false,
              message: "Sorry, I couldn't find that appointment. Please check your appointment details and try again."
            })
          }],
          isError: true
        };
      }

      // Get company data for timezone
      const { data: companyData } = await supabase
        .from('companies')
        .select('city, country')
        .eq('id', params.companyId)
        .single();

      // Only use new meeting time if provided, otherwise keep existing
      let updatedMeetingTime = existingMeeting.meeting_time;
      
      if (params.meetingTime) {
        // Get timezone using our utility
        const timezone = getTimezoneFromLocation(
          companyData?.city || "", 
          companyData?.country || ""
        );
        
        // Convert to UTC with our utility
        const utcMeetingTime = convertToUTC(params.meetingTime, timezone);
        updatedMeetingTime = utcMeetingTime.toISOString();
        
        // Check availability for the new time if it's different
        if (updatedMeetingTime !== existingMeeting.meeting_time) {
          // Skip availability check for the meeting's own timeslot
          const { data: conflictingMeetings } = await supabase
            .from('meetings')
            .select('id')
            .eq('company_id', params.companyId)
            .eq('status', 'scheduled')
            .neq('id', params.meetingId)  // Exclude the current meeting
            .gte('meeting_time', updatedMeetingTime)
            .lt('meeting_time', new Date(new Date(updatedMeetingTime).getTime() + 
                 (params.duration || existingMeeting.duration || 60) * 60000).toISOString());

          if (conflictingMeetings && conflictingMeetings.length > 0) {
            return {
              content: [{
                type: "text" as const,
                text: JSON.stringify({
                  success: false,
                  message: "Sorry, that time is not available. Please choose a different time."
                })
              }],
              isError: true
            };
          }
        }
      }
      
      // Prepare update object with only provided fields
      const updateData: any = {
        updated_at: new Date().toISOString()
      };
      
      if (params.meetingTime) updateData.meeting_time = updatedMeetingTime;
      if (params.duration) updateData.duration = params.duration;
      if (params.title) updateData.title = params.title;
      if (params.status) updateData.status = params.status;
      if (params.notes !== undefined) updateData.notes = params.notes;
      if (params.isVirtual !== undefined) updateData.is_virtual = params.isVirtual;
      if (params.meetingTypeId) updateData.meeting_type_id = params.meetingTypeId;

      // Update the meeting
      const { data: updatedMeeting, error } = await supabase
        .from('meetings')
        .update(updateData)
        .eq('id', params.meetingId)
        .select()
        .single();

      if (error) {
        console.error('Error updating meeting:', error);
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              success: false,
              message: "Sorry, I ran into a technical issue updating your appointment. Please try again later."
            })
          }],
          isError: true
        };
      }

      // Format the time in a human-readable way
      const meetingDate = new Date(updatedMeeting.meeting_time);
      const timeString = meetingDate.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      });
      const dateString = meetingDate.toLocaleDateString('en-US', { 
        weekday: 'long',
        month: 'long',
        day: 'numeric' 
      });

      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            success: true,
            meeting: updatedMeeting,
            formattedTime: timeString,
            formattedDate: dateString,
            message: "Your appointment has been successfully updated."
          })
        }]
      };
    } catch (error) {
      console.error('Error updating meeting:', error);
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            success: false,
            message: "Sorry, I couldn't update your appointment. Please try again later."
          })
        }],
        isError: true
      };
    }
  },
  
  // Add client meetings handler
  getClientMeetings: async (params: { companyId: string, clientId: string }, extra: any) => {
    try {
      // Get upcoming and recent meetings for this client
      const today = new Date();
      const pastDate = new Date();
      pastDate.setDate(today.getDate() - 30); // Past 30 days
      
      const futureDate = new Date();
      futureDate.setDate(today.getDate() + 90); // Next 90 days
      
      const { data: meetings, error } = await supabase
        .from('meetings')
        .select('*, meeting_types(name, color, duration)')
        .eq('company_id', params.companyId)
        .eq('client_id', params.clientId)
        .gte('meeting_time', pastDate.toISOString())
        .lte('meeting_time', futureDate.toISOString())
        .order('meeting_time', { ascending: true });
        
      if (error) {
        console.error('Error fetching client meetings:', error);
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify([])
          }],
          isError: true
        };
      }
      
      // Format meeting times for easier consumption
      const formattedMeetings = meetings.map(meeting => {
        const meetingDate = new Date(meeting.meeting_time);
        const isPastMeeting = meetingDate < today;
        const isFutureMeeting = meetingDate >= today;
        
        return {
          ...meeting,
          formatted_date: meetingDate.toLocaleDateString('en-US', { 
            weekday: 'long',
            month: 'long', 
            day: 'numeric' 
          }),
          formatted_time: meetingDate.toLocaleTimeString('en-US', { 
            hour: 'numeric', 
            minute: '2-digit',
            hour12: true 
          }),
          is_past: isPastMeeting,
          is_future: isFutureMeeting,
          relative_time: isPastMeeting ? 'past' : 'future',
          system_current_time: today.toISOString()
        };
      });

      // Separate past and future meetings for clarity
      const pastMeetings = formattedMeetings.filter(m => m.is_past);
      const futureMeetings = formattedMeetings.filter(m => m.is_future);
      
      // Create a structured response with explicit metadata
      const meetingData = {
        all_meetings: formattedMeetings,
        future_meetings: futureMeetings,
        past_meetings: pastMeetings,
        has_future_meetings: futureMeetings.length > 0,
        has_past_meetings: pastMeetings.length > 0,
        current_time: today.toISOString()
      };

      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify(meetingData)
        }]
      };
    } catch (error) {
      console.error('Error in getClientMeetings handler:', error);
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            all_meetings: [],
            future_meetings: [],
            past_meetings: [],
            has_future_meetings: false,
            has_past_meetings: false,
            error: true,
            current_time: new Date().toISOString()
          })
        }],
        isError: true
      };
    }
  },
  
  // Add meeting types handler
  getMeetingTypes: async (params: { companyId: string }, extra: any) => {
    try {
      const { data: meetingTypes, error } = await supabase
        .from('meeting_types')
        .select('*')
        .eq('company_id', params.companyId);

      if (error) {
        console.error('Error fetching meeting types:', error);
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify([])
          }],
          isError: true
        };
      }

      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify(meetingTypes)
        }]
      };
    } catch (error) {
      console.error('Error in getMeetingTypes handler:', error);
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify([])
        }],
        isError: true
      };
    }
  },

  // Add client creation handler
  createClient: async (params: CreateClientParams, extra: any) => {
    try {
      // Validate required fields
      if (!params.name || !params.phone || !params.companyId) {
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              success: false,
              message: "Missing required information. Please provide name, phone, and company ID."
            })
          }],
          isError: true
        };
      }

      // Format phone number if needed
      let formattedPhone = params.phone;
      if (!formattedPhone.startsWith('+')) {
        // Assume North American number if no country code
        formattedPhone = `+1${formattedPhone.replace(/\D/g, '')}`;
      }

      // Check if client already exists with this phone
      const { data: existingClient } = await supabase
        .from('clients')
        .select('id, name')
        .eq('phone', formattedPhone)
        .eq('company_id', params.companyId)
        .single();

      if (existingClient) {
        console.log('Client already exists:', existingClient);
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              success: true,
              message: "This client is already in our system.",
              client: existingClient
            })
          }]
        };
      }

      // Create new client based on actual schema
      const newClient = {
        name: params.name,
        phone: formattedPhone,
        email: params.email || null,
        notes: params.notes || null,
        company_id: params.companyId,
        status: 'active',
        preferences: {
          aiAutoResponseEnabled: true
        }
      };

      const { data: createdClient, error } = await supabase
        .from('clients')
        .insert(newClient)
        .select('*')
        .single();

      if (error) {
        console.error('Error creating client:', error);
        throw error;
      }

      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            success: true,
            message: "Client created successfully",
            client: createdClient
          })
        }]
      };
    } catch (error) {
      console.error('Error in createClient handler:', error);
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            success: false,
            message: "Could not complete this action right now."
          })
        }],
        isError: true
      };
    }
  }
};

// Add global flags for tool registration
declare global {
  var __MCP_TOOL_CHECK_AVAILABILITY_REGISTERED: boolean;
  var __MCP_TOOL_CREATE_MEETING_REGISTERED: boolean;
  var __MCP_TOOL_CANCEL_MEETING_REGISTERED: boolean;
  var __MCP_TOOL_EDIT_MEETING_REGISTERED: boolean;
  var __MCP_RESOURCE_GET_CLIENT_MEETINGS_REGISTERED: boolean;
  var __MCP_RESOURCE_GET_MEETING_TYPES_REGISTERED: boolean;
  var __MCP_TOOL_CREATE_CLIENT_REGISTERED: boolean;
}

if (typeof globalThis.__MCP_TOOL_CHECK_AVAILABILITY_REGISTERED === 'undefined') {
  globalThis.__MCP_TOOL_CHECK_AVAILABILITY_REGISTERED = false;
}

if (typeof globalThis.__MCP_TOOL_CREATE_MEETING_REGISTERED === 'undefined') {
  globalThis.__MCP_TOOL_CREATE_MEETING_REGISTERED = false;
}

if (typeof globalThis.__MCP_TOOL_CANCEL_MEETING_REGISTERED === 'undefined') {
  globalThis.__MCP_TOOL_CANCEL_MEETING_REGISTERED = false;
}

if (typeof globalThis.__MCP_TOOL_EDIT_MEETING_REGISTERED === 'undefined') {
  globalThis.__MCP_TOOL_EDIT_MEETING_REGISTERED = false;
}

if (typeof globalThis.__MCP_RESOURCE_GET_CLIENT_MEETINGS_REGISTERED === 'undefined') {
  globalThis.__MCP_RESOURCE_GET_CLIENT_MEETINGS_REGISTERED = false;
}

if (typeof globalThis.__MCP_RESOURCE_GET_MEETING_TYPES_REGISTERED === 'undefined') {
  globalThis.__MCP_RESOURCE_GET_MEETING_TYPES_REGISTERED = false;
}

if (typeof globalThis.__MCP_TOOL_CREATE_CLIENT_REGISTERED === 'undefined') {
  globalThis.__MCP_TOOL_CREATE_CLIENT_REGISTERED = false;
}

// Create MCP server instance
let serverInstance: any = null;

export function getServer() {
  if (!serverInstance) {
    // @ts-ignore
    serverInstance = new McpServer({
      name: "Meeting Manager",
      version: "1.0.0",
      description: `A service for managing appointments and bookings.

Available tools:
- checkAvailability: Check if a time slot is available
  Parameters:
  - companyId: Company UUID
  - meetingTime: ISO date string
  - duration: Optional duration in minutes

- createMeeting: Book a new appointment
  Parameters:
  - companyId: Company UUID
  - clientId: Client UUID
  - meetingTypeId: Service type UUID
  - meetingTime: ISO date string
  - title: Meeting title
  - duration: Optional duration in minutes
  - notes: Optional notes

- cancelMeeting: Cancel an existing appointment
  Parameters:
  - companyId: Company UUID
  - meetingId: Meeting UUID
  - notes: Optional cancellation notes

- editMeeting: Edit an existing appointment
  Parameters:
  - companyId: Company UUID
  - meetingId: Meeting UUID
  - meetingTime: New meeting time (ISO date string)
  - duration: New meeting duration in minutes
  - title: New meeting title
  - status: New meeting status
  - notes: Optional new notes

Available resources:
- getMeetingTypes: Get all meeting types for a company
  Format: meeting-types://{companyId}

- getClientMeetings: Get all upcoming and recent meetings for a client
  Format: client-meetings://{companyId}/{clientId}

- createClient: Create a new client record
  Parameters:
  - companyId: Company UUID
  - name: Client's name
  - phone: Client's phone number (with or without country code)
  - email: Optional email address
  - notes: Optional notes about the client
  - carMake: Optional car make
  - carModel: Optional car model
  - carColor: Optional car color`
    });

    // Define resources for data access
    serverInstance.resource(
      'getMeetingTypes',
      new ResourceTemplate('meeting-types://{companyId}', { list: undefined }),
      async (uri: { href: string }) => {
        try {
          const params = new URL(uri.href).pathname.split('/');
          const companyId = params[params.length - 1];

          const { data: meetingTypes, error } = await supabase
            .from('meeting_types')
            .select('*')
            .eq('company_id', companyId);

          if (error) {
            throw error;
          }

          return {
            contents: [{
              uri: uri.href,
              text: JSON.stringify(meetingTypes)
            }]
          };
        } catch (error) {
          console.error('Error fetching meeting types:', error);
          throw error;
        }
      }
    );
    
    serverInstance.resource(
      'getClientMeetings',
      new ResourceTemplate('client-meetings://{companyId}/{clientId}', { list: undefined }),
      async (uri: { href: string }) => {
        try {
          const params = new URL(uri.href).pathname.split('/');
          const clientId = params[params.length - 1];
          const companyId = params[params.length - 2];
          
          // Get upcoming and recent meetings for this client
          const today = new Date();
          const pastDate = new Date();
          pastDate.setDate(today.getDate() - 30); // Past 30 days
          
          const futureDate = new Date();
          futureDate.setDate(today.getDate() + 90); // Next 90 days
          
          const { data: meetings, error } = await supabase
            .from('meetings')
            .select('*, meeting_types(name, color, duration)')
            .eq('company_id', companyId)
            .eq('client_id', clientId)
            .gte('meeting_time', pastDate.toISOString())
            .lte('meeting_time', futureDate.toISOString())
            .order('meeting_time', { ascending: true });
            
          if (error) {
            throw error;
          }
          
          // Format meeting times for easier consumption
          const formattedMeetings = meetings.map(meeting => {
            const meetingDate = new Date(meeting.meeting_time);
            return {
              ...meeting,
              formatted_date: meetingDate.toLocaleDateString('en-US', { 
                weekday: 'long',
                month: 'long', 
                day: 'numeric' 
              }),
              formatted_time: meetingDate.toLocaleTimeString('en-US', { 
                hour: 'numeric', 
                minute: '2-digit',
                hour12: true 
              })
            };
          });

          return {
            contents: [{
              uri: uri.href,
              text: JSON.stringify(formattedMeetings)
            }]
          };
        } catch (error) {
          console.error('Error fetching client meetings:', error);
          throw error;
        }
      }
    );

    // Register tools with better error handling
    const registerTool = (name: string, handler: Function) => {
      if (!serverInstance) return;
      
      try {
        if (name === 'checkAvailability') {
          serverInstance.tool(
            name,
            'Check if a time slot is available',
            {
              companyId: z.string().uuid(),
              meetingTime: z.string(),
              duration: z.number().optional()
            },
            toolHandlers[name]
          );
        } else if (name === 'checkDailyAvailability') {
          serverInstance.tool(
            name,
            'Check daily availability',
            {
              companyId: z.string().uuid(),
              date: z.string().optional(),
              duration: z.number().optional(),
              onlyAvailable: z.boolean().optional()
            },
            toolHandlers[name]
          );
        } else if (name === 'createMeeting') {
          serverInstance.tool(
            name,
            'Create a new meeting',
            {
              companyId: z.string().uuid(),
              clientId: z.string().uuid(),
              meetingTypeId: z.string().uuid(),
              meetingTime: z.string(),
              title: z.string(),
              duration: z.number().optional(),
              isVirtual: z.boolean().optional(),
              notes: z.string().optional()
            },
            toolHandlers[name]
          );
        } else if (name === 'cancelMeeting') {
          serverInstance.tool(
            name,
            'Cancel an existing appointment',
            {
              companyId: z.string().uuid(),
              meetingId: z.string().uuid(),
              notes: z.string().optional()
            },
            toolHandlers[name]
          );
        } else if (name === 'editMeeting') {
          serverInstance.tool(
            name,
            'Edit an existing appointment',
            {
              companyId: z.string().uuid(),
              meetingId: z.string().uuid(),
              meetingTime: z.string(),
              duration: z.number().optional(),
              title: z.string(),
              status: z.enum(['scheduled', 'completed', 'cancelled', 'no_show']),
              notes: z.string().optional()
            },
            toolHandlers[name]
          );
        } else if (name === 'createClient') {
          serverInstance.tool(
            name,
            'Create a new client',
            {
              companyId: z.string().uuid(),
              name: z.string(),
              phone: z.string(),
              email: z.string().optional(),
              notes: z.string().optional()
            },
            toolHandlers[name]
          );
        } else if (name === 'getClientMeetings') {
          serverInstance.tool(
            name,
            'Get meetings for a client',
            {
              companyId: z.string().uuid(),
              clientId: z.string().uuid()
            },
            toolHandlers[name]
          );
        }
        console.log(`✅ Registered tool: ${name}`);
      } catch (error: any) {
        // If error is about tool already being registered, that's fine
        if (error.message?.includes('already registered')) {
          console.log(`ℹ️ Tool already registered: ${name}`);
        } else {
          console.error(`Error registering tool ${name}:`, error);
        }
      }
    };

    // Register all tools
    registerTool('checkAvailability', toolHandlers.checkAvailability);
    registerTool('checkDailyAvailability', toolHandlers.checkDailyAvailability);
    registerTool('createMeeting', toolHandlers.createMeeting);
    registerTool('cancelMeeting', toolHandlers.cancelMeeting);
    registerTool('editMeeting', toolHandlers.editMeeting);
    registerTool('createClient', toolHandlers.createClient);
    registerTool('getClientMeetings', toolHandlers.getClientMeetings);

    // Add signin method
    serverInstance.signin = async (token: string) => {
      try {
        const { data: { user }, error } = await supabase.auth.getUser(token);
        if (error) throw error;
        return user;
      } catch (error) {
        console.error('Error signing in:', error);
        throw error;
      }
    };
  }

  return serverInstance;
}

// Helper function to check availability
async function checkAvailability(params: CheckAvailabilityParams) {
  try {
    // Set a flag for fast-path availability checking
    const fastPathCheck = params.fastPath === true;
    console.log(`Using ${fastPathCheck ? 'fast-path' : 'standard'} availability check`);
    
    // Handle the case where date and time are provided separately
    let meetingTimeStr: string | undefined = params.meetingTime;
    
    // If receiving separate date and time parameters, combine them
    if (!meetingTimeStr && params.date && params.time) {
      console.log(`Combining date: ${params.date} and time: ${params.time}`);
      meetingTimeStr = `${params.date}T${params.time}:00`;
    }
    
    // Check if we have a valid meeting time string
    if (typeof meetingTimeStr !== 'string') {
      console.error('Invalid meeting time provided:', meetingTimeStr);
      throw new Error('Invalid meeting time provided');
    }
    
    // At this point TypeScript knows meetingTimeStr is a string
    try {
      const meetingTime = new Date(meetingTimeStr);
      
      // Verify it's a valid date
      if (isNaN(meetingTime.getTime())) {
        throw new Error('Invalid date format');
      }
      
      // Add additional validation for timezone correctness
      // Parse the date with DateTime for better timezone handling
      const parsedDateTime = DateTime.fromISO(meetingTimeStr);
      if (!parsedDateTime.isValid) {
        console.error('Meeting time is not a valid ISO string:', meetingTimeStr);
        throw new Error('Invalid meeting time format');
      }
      
      // Verify the hour to catch potential timezone issues
      console.log(`Parsed meeting hour (UTC): ${parsedDateTime.hour}`);
      
      // If we get here, we know meetingTime is valid
      console.log(`Valid meeting time: ${meetingTime.toISOString()}`);
      
      // Format ISO string safely - No timezone conversion needed
      // The AI model is expected to handle the timezone conversion based on company location
      const meetingDate = new Date(meetingTimeStr);
      console.log(`Parsed meeting date: ${meetingDate.toISOString()}`);
      
      const startTimeISO = meetingDate.toISOString();
      const endTime = new Date(meetingDate.getTime() + (params.duration || 60) * 60000);
      const endTimeISO = endTime.toISOString();

      console.log(`Checking availability for time range: ${startTimeISO} to ${endTimeISO}`);

      // Fast path optimization: Use a COUNT query instead of returning full records
      // This is much more efficient for the database and reduces data transfer
      if (fastPathCheck) {
        const { count, error } = await supabase
          .from('meetings')
          .select('id', { count: 'exact', head: true }) // Only get count, not records
          .eq('company_id', params.companyId)
          .eq('status', 'scheduled')
          .gte('meeting_time', startTimeISO)
          .lt('meeting_time', endTimeISO);
          
        if (error) {
          console.error('Error in fast path availability check:', error);
          throw error;
        }
        
        return {
          available: count === 0,
          existingMeetings: count,
          meetingTime: startTimeISO // Return the parsed meeting time for downstream use
        };
      }
      
      // Standard path - get the actual meetings (used when we need details)
      const { data: existingMeetings } = await supabase
        .from('meetings')
        .select('*')
        .eq('company_id', params.companyId)
        .eq('status', 'scheduled')
        .gte('meeting_time', startTimeISO)
        .lt('meeting_time', endTimeISO);

      return {
        available: !existingMeetings?.length,
        existingMeetings: existingMeetings?.length || 0,
        meetingTime: startTimeISO // Return the parsed meeting time for downstream use
      };
    } catch (error: any) {
      console.error('Error checking availability:', error);
      throw new Error(`Failed to check availability: ${error.message}`);
    }
  } catch (error: any) {
    console.error('Error checking availability:', error);
    throw new Error(`Failed to check availability: ${error.message}`);
  }
}

// Define parameter schemas as raw objects
const checkAvailabilitySchema = {
  companyId: z.string().uuid(),
  meetingTime: z.string().optional(),
  date: z.string().optional(),
  time: z.string().optional(),
  duration: z.number().optional(),
  fastPath: z.boolean().optional(), // Add fastPath option
};

const createMeetingSchema = {
  companyId: z.string().uuid(),
  clientId: z.string().uuid(),
  meetingTypeId: z.string().uuid(),
  meetingTime: z.string(),
  title: z.string(),
  duration: z.number().optional(),
  isVirtual: z.boolean().optional(),
  notes: z.string().optional(),
};

// Define types based on schemas
type CheckAvailabilityParams = {
  companyId: string;
  meetingTime?: string;
  date?: string;
  time?: string;
  duration?: number;
  fastPath?: boolean; // Add fastPath option
};

type CheckDailyAvailabilityParams = {
  companyId: string;
  date?: string;
  duration?: number;
  onlyAvailable?: boolean;
};

type CreateMeetingParams = {
  companyId: string;
  clientId: string;
  meetingTypeId: string;
  meetingTime: string;
  title: string;
  duration?: number;
  isVirtual?: boolean;
  notes?: string;
};

type CancelMeetingParams = {
  companyId: string;
  meetingId: string;
  notes?: string;
};

type EditMeetingParams = {
  companyId: string;
  meetingId: string;
  meetingTime?: string;
  duration?: number;
  title?: string;
  status?: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  notes?: string;
  isVirtual?: boolean;
  meetingTypeId?: string;
};

type CreateClientParams = {
  companyId: string;
  name: string;
  phone: string;
  email?: string;
  notes?: string;
};

type GetClientMeetingsParams = {
  companyId: string;
  clientId: string;
};

export { toolHandlers };
export default getServer(); 