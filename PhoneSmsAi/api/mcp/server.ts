import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { supabase } from "../../lib/supabase-api";
import { getTimezoneForLocation, convertToUTC } from "../../src/utils/countries";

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

// Create MCP server instance
const server = new McpServer({
  name: "Meeting Manager",
  version: "1.0.0"
});

// Define resources for data access
server.resource(
  'getMeetingTypes',
  new ResourceTemplate('meeting-types://{companyId}', { list: undefined }),
  async (uri) => {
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
      console.error('Error getting meeting types:', error);
      throw new Error('Failed to get meeting types');
    }
  }
);

// Create a map to store tool handlers
const toolHandlers = new Map();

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

// Helper function to check availability
async function checkAvailability(params: CheckAvailabilityParams) {
  try {
    // Get company timezone
    const { data: companyData } = await supabase
      .from('companies')
      .select('city, country')
      .eq('id', params.companyId)
      .single();

    const timezone = getTimezoneForLocation(
      companyData?.city || '', 
      companyData?.country || 'US'
    );

    // Convert meeting time to UTC
    const utcMeetingTime = convertToUTC(new Date(params.meetingTime), timezone);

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

// Define tools for actions
server.tool(
  'checkAvailability',
  'Check if a time slot is available',
  {
    companyId: z.string().uuid(),
    meetingTime: z.string(),
    duration: z.number().optional()
  },
  async (params: CheckAvailabilityParams) => {
    try {
      const availability = await checkAvailability(params);
      return {
        content: [{
          type: 'text',
          text: JSON.stringify(availability)
        }]
      };
    } catch (error) {
      console.error('Error checking availability:', error);
      return {
        content: [{
          type: 'text',
          text: 'Failed to check availability'
        }],
        isError: true
      };
    }
  }
);

server.tool(
  'createMeeting',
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
  async (params: CreateMeetingParams) => {
    try {
      // First check availability directly
      const availability = await checkAvailability({
        companyId: params.companyId,
        meetingTime: params.meetingTime,
        duration: params.duration,
      });

      if (!availability.available) {
        return {
          content: [{
            type: 'text',
            text: 'Time slot is not available'
          }],
          isError: true
        };
      }

      // Create the meeting
      const { data: meeting, error } = await supabase
        .from('meetings')
        .insert({
          company_id: params.companyId,
          client_id: params.clientId,
          meeting_type_id: params.meetingTypeId,
          title: params.title,
          meeting_time: params.meetingTime,
          duration: params.duration || 60,
          is_virtual: params.isVirtual || false,
          meeting_link: params.isVirtual ? 'To be provided' : null,
          status: 'scheduled',
          notes: params.notes,
          created_by: 'ai',
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      return {
        content: [{
          type: 'text',
          text: JSON.stringify(meeting)
        }]
      };
    } catch (error) {
      console.error('Error creating meeting:', error);
      return {
        content: [{
          type: 'text',
          text: 'Failed to create meeting'
        }],
        isError: true
      };
    }
  }
);

export default server; 