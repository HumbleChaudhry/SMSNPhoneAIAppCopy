// Temporarily disable type checking for MCP SDK imports
// @ts-ignore
const { McpServer, ResourceTemplate } = require('@modelcontextprotocol/sdk/dist/cjs/server/mcp');
import { z } from "zod";
import { supabase } from "../../lib/supabase-api";
import { DateTime } from 'luxon';
import { getTimezoneFromLocation, convertToUTC } from "../../src/utils/timezones";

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
      
      // Format the time in a human-readable way
      const meetingDate = new Date(params.meetingTime);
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
            formattedTime: timeString,
            formattedDate: dateString,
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

  createMeeting: async (params: CreateMeetingParams, extra: any) => {
    try {
      // Validate meeting type ID
      if (!params.meetingTypeId || params.meetingTypeId === 'appropriate-id-from-meeting-types-list') {
        console.error('Invalid meeting type ID provided:', params.meetingTypeId);
        // Get a real meeting type as a fallback
        const { data: fallbackTypes } = await supabase
          .from('meeting_types')
          .select('id, name')
          .eq('company_id', params.companyId)
          .limit(1);
        
        if (fallbackTypes && fallbackTypes.length > 0) {
          console.log('Using fallback meeting type:', fallbackTypes[0]);
          params.meetingTypeId = fallbackTypes[0].id;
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

      // First check availability directly
      const availability = await checkAvailability({
        companyId: params.companyId,
        meetingTime: params.meetingTime,
        duration: params.duration,
      });

      if (!availability.available) {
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

      // Get company data for timezone
      const { data: companyData } = await supabase
        .from('companies')
        .select('city, country')
        .eq('id', params.companyId)
        .single();

      // Replace the manual timezone determination with our utility function
      const timezone = getTimezoneFromLocation(
        companyData?.city || "", 
        companyData?.country || ""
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

      // Format the time in a human-readable way
      const meetingDate = new Date(meeting.meeting_time);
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
            meeting,
            formattedTime: timeString,
            formattedDate: dateString,
            serviceName: meetingType?.name || 'Car Wash',
            duration: meetingType?.duration || 60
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
  }
};

// Add global flags for tool registration
declare global {
  var __MCP_TOOL_CHECK_AVAILABILITY_REGISTERED: boolean;
  var __MCP_TOOL_CREATE_MEETING_REGISTERED: boolean;
}

if (typeof globalThis.__MCP_TOOL_CHECK_AVAILABILITY_REGISTERED === 'undefined') {
  globalThis.__MCP_TOOL_CHECK_AVAILABILITY_REGISTERED = false;
}

if (typeof globalThis.__MCP_TOOL_CREATE_MEETING_REGISTERED === 'undefined') {
  globalThis.__MCP_TOOL_CREATE_MEETING_REGISTERED = false;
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
  - notes: Optional notes`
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
    registerTool('createMeeting', toolHandlers.createMeeting);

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
    // Get company timezone
    const { data: companyData } = await supabase
      .from('companies')
      .select('city, country')
      .eq('id', params.companyId)
      .single();

    // Use our timezone utility instead of the inline function
    const timezone = getTimezoneFromLocation(
      companyData?.city || "", 
      companyData?.country || ""
    );
    
    // Use our utility function to convert to UTC
    const utcMeetingTime = convertToUTC(params.meetingTime, timezone);

    // Check for overlapping meetings
    const { data: existingMeetings } = await supabase
      .from('meetings')
      .select('*')
      .eq('company_id', params.companyId)
      .eq('status', 'scheduled')
      .gte('meeting_time', utcMeetingTime.toISOString())
      .lt('meeting_time', new Date(utcMeetingTime.getTime() + (params.duration || 60) * 60000).toISOString());

    return {
      available: !existingMeetings?.length,
      existingMeetings: existingMeetings?.length || 0
    };
  } catch (error) {
    console.error('Error checking availability:', error);
    throw new Error('Failed to check availability');
  }
}

// Define parameter schemas as raw objects
const checkAvailabilitySchema = {
  companyId: z.string().uuid(),
  meetingTime: z.string(),
  duration: z.number().optional(),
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
  meetingTime: string;
  duration?: number;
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

export { toolHandlers };
export default getServer(); 