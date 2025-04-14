import { 
  SchedulingProvider, 
  SchedulingProviderType, 
  AvailabilityResult, 
  SchedulingResult, 
  SchedulingParams,
  TimeSlot
} from './SchedulingAdapterService';
import { supabase } from '../../lib/supabase';

/**
 * Custom API Provider implementation
 * This provider allows integration with any external scheduling API by configuring
 * the appropriate endpoints and field mappings.
 */
export class CustomApiProvider implements SchedulingProvider {
  private apiEndpoint?: string;
  private availabilityEndpoint?: string;
  private bookingEndpoint?: string;
  private cancellationEndpoint?: string;
  private rescheduleEndpoint?: string;
  private apiKey?: string;
  private headers: Record<string, string>;
  private fieldMapping: Record<string, string>;
  
  constructor(config: {
    apiEndpoint?: string;
    availabilityEndpoint?: string;
    bookingEndpoint?: string;
    cancellationEndpoint?: string;
    rescheduleEndpoint?: string;
    apiKey?: string;
    headers?: Record<string, string>;
    fieldMapping?: Record<string, string>;
  }) {
    this.apiEndpoint = config.apiEndpoint;
    this.availabilityEndpoint = config.availabilityEndpoint;
    this.bookingEndpoint = config.bookingEndpoint;
    this.cancellationEndpoint = config.cancellationEndpoint;
    this.rescheduleEndpoint = config.rescheduleEndpoint;
    this.apiKey = config.apiKey;
    this.headers = config.headers || {};
    this.fieldMapping = config.fieldMapping || {};
    
    // Set default headers if apiKey is provided
    if (this.apiKey && !this.headers['Authorization']) {
      this.headers['Authorization'] = `Bearer ${this.apiKey}`;
    }
    
    if (!this.headers['Content-Type']) {
      this.headers['Content-Type'] = 'application/json';
    }
  }
  
  getProviderName(): string {
    return "Custom API";
  }
  
  getProviderType(): SchedulingProviderType {
    return SchedulingProviderType.CUSTOM_API;
  }
  
  /**
   * Maps our field names to the external API field names based on configuration
   */
  private mapFields(data: Record<string, any>, mapping: Record<string, string>): Record<string, any> {
    const result: Record<string, any> = {};
    
    Object.entries(data).forEach(([key, value]) => {
      const mappedKey = mapping[key] || key;
      result[mappedKey] = value;
    });
    
    return result;
  }
  
  /**
   * Makes an HTTP request to the external API
   */
  private async makeApiRequest(
    endpoint: string, 
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH', 
    data?: any
  ): Promise<any> {
    try {
      const url = this.apiEndpoint 
        ? `${this.apiEndpoint}${endpoint}` 
        : endpoint;
        
      const options: RequestInit = {
        method,
        headers: this.headers,
        body: data ? JSON.stringify(data) : undefined
      };
      
      const response = await fetch(url, options);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API request failed: ${response.status} ${errorText}`);
      }
      
      // Try to parse as JSON, but don't fail if not JSON
      try {
        return await response.json();
      } catch (e) {
        return await response.text();
      }
    } catch (error) {
      console.error(`Error making API request to ${endpoint}:`, error);
      throw error;
    }
  }
  
  /**
   * Check if a time slot is available in the external system
   */
  async checkAvailability(companyId: string, startTime: Date, endTime: Date, duration: number): Promise<AvailabilityResult> {
    try {
      if (!this.availabilityEndpoint) {
        return {
          available: false,
          message: "Availability endpoint not configured."
        };
      }
      
      // Map the fields according to configuration
      const payload = this.mapFields({
        companyId,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        duration
      }, this.fieldMapping);
      
      // Make API request
      const response = await this.makeApiRequest(
        this.availabilityEndpoint,
        'POST',
        payload
      );
      
      // Parse response according to documentation or example response
      const available = response.available || false;
      const suggestedSlots = response.suggestedSlots || response.slots || [];
      
      // Transform suggested slots to our format
      const mappedSlots: TimeSlot[] = suggestedSlots.map((slot: any) => ({
        startTime: new Date(slot.startTime || slot.start),
        endTime: new Date(slot.endTime || slot.end)
      }));
      
      return {
        available,
        suggestedSlots: mappedSlots.length > 0 ? mappedSlots : undefined,
        message: response.message || (available 
          ? "The requested time is available." 
          : "The requested time is not available.")
      };
    } catch (error) {
      console.error('Error checking availability with custom API:', error);
      return {
        available: false,
        message: "Error checking availability with external system."
      };
    }
  }
  
  /**
   * Schedule a meeting using the external API
   */
  async scheduleMeeting(params: SchedulingParams): Promise<SchedulingResult> {
    try {
      if (!this.bookingEndpoint) {
        return {
          success: false,
          message: "Booking endpoint not configured."
        };
      }
      
      // Get client details to include in the booking
      const { data: clientData, error: clientError } = await supabase
        .from('clients')
        .select('name, email, phone')
        .eq('id', params.clientId)
        .single();
      
      if (clientError) {
        console.error('Error fetching client data:', clientError);
        return {
          success: false,
          message: "Failed to retrieve client information."
        };
      }
      
      // Map the fields according to configuration
      const payload = this.mapFields({
        companyId: params.companyId,
        clientId: params.clientId,
        clientName: params.clientName || clientData.name,
        clientEmail: params.clientEmail || clientData.email,
        clientPhone: params.clientPhone || clientData.phone,
        meetingTypeId: params.meetingTypeId,
        startTime: params.startTime.toISOString(),
        duration: params.duration,
        title: params.title,
        description: params.description,
        isVirtual: params.isVirtual,
        location: params.location
      }, this.fieldMapping);
      
      // Make API request
      const response = await this.makeApiRequest(
        this.bookingEndpoint,
        'POST',
        payload
      );
      
      // Extract external meeting ID if provided
      const externalMeetingId = response.id || response.meetingId || response.appointmentId;
      
      // Create the meeting in our database with reference to external system
      const { data: meetingData, error: meetingError } = await supabase
        .from('meetings')
        .insert({
          company_id: params.companyId,
          client_id: params.clientId,
          meeting_type_id: params.meetingTypeId,
          title: params.title,
          description: params.description || null,
          meeting_time: params.startTime.toISOString(),
          duration: params.duration,
          is_virtual: params.isVirtual !== undefined ? params.isVirtual : true,
          meeting_link: params.isVirtual !== false ? 'To be provided' : null,
          location: params.location || null,
          status: 'scheduled',
          created_by: 'ai',
          calendar_event_id: externalMeetingId
        })
        .select()
        .single();
        
      if (meetingError) {
        console.error('Error creating meeting with custom API:', meetingError);
        return {
          success: false,
          message: "Failed to create the meeting in our system, though it may have been created in the external system."
        };
      }
      
      return {
        success: true,
        meetingId: meetingData.id,
        externalMeetingId,
        meetingTime: meetingData.meeting_time,
        meetingDuration: meetingData.duration,
        message: response.message || "Meeting scheduled successfully."
      };
    } catch (error) {
      console.error('Error scheduling meeting with custom API:', error);
      return {
        success: false,
        message: "Error scheduling meeting with external system."
      };
    }
  }
  
  /**
   * Cancel a meeting in the external system
   */
  async cancelMeeting(meetingId: string, externalMeetingId?: string): Promise<boolean> {
    try {
      if (!this.cancellationEndpoint) {
        return false;
      }
      
      // Get the external event ID if not provided
      let externalId = externalMeetingId;
      
      if (!externalId) {
        const { data: meeting, error } = await supabase
          .from('meetings')
          .select('calendar_event_id')
          .eq('id', meetingId)
          .single();
          
        if (error || !meeting?.calendar_event_id) {
          console.error('Error retrieving external meeting ID:', error);
          return false;
        }
        
        externalId = meeting.calendar_event_id;
      }
      
      // Map the fields according to configuration
      const payload = this.mapFields({
        meetingId,
        externalMeetingId: externalId
      }, this.fieldMapping);
      
      // Make API request
      await this.makeApiRequest(
        this.cancellationEndpoint,
        'POST',
        payload
      );
      
      // Update the meeting status in our database
      const { error } = await supabase
        .from('meetings')
        .update({ status: 'cancelled' })
        .eq('id', meetingId);
        
      return !error;
    } catch (error) {
      console.error('Error cancelling meeting with custom API:', error);
      return false;
    }
  }
  
  /**
   * Reschedule a meeting in the external system
   */
  async rescheduleMeeting(meetingId: string, newStartTime: Date, newDuration?: number, externalMeetingId?: string): Promise<SchedulingResult> {
    try {
      if (!this.rescheduleEndpoint) {
        return {
          success: false,
          message: "Reschedule endpoint not configured."
        };
      }
      
      // Get the existing meeting
      const { data: existingMeeting, error: fetchError } = await supabase
        .from('meetings')
        .select('*')
        .eq('id', meetingId)
        .single();
        
      if (fetchError || !existingMeeting) {
        console.error('Error fetching meeting to reschedule:', fetchError);
        return {
          success: false,
          message: "Meeting not found or could not be retrieved."
        };
      }
      
      // Get the external event ID if not provided
      const externalId = externalMeetingId || existingMeeting.calendar_event_id;
      
      if (!externalId) {
        return {
          success: false,
          message: "No external meeting ID associated with this meeting."
        };
      }
      
      // Map the fields according to configuration
      const payload = this.mapFields({
        meetingId,
        externalMeetingId: externalId,
        newStartTime: newStartTime.toISOString(),
        newDuration: newDuration || existingMeeting.duration
      }, this.fieldMapping);
      
      // Make API request
      const response = await this.makeApiRequest(
        this.rescheduleEndpoint,
        'POST',
        payload
      );
      
      // Update the meeting in our database
      const { data: updatedMeeting, error: updateError } = await supabase
        .from('meetings')
        .update({
          meeting_time: newStartTime.toISOString(),
          duration: newDuration || existingMeeting.duration,
          updated_at: new Date().toISOString()
        })
        .eq('id', meetingId)
        .select()
        .single();
        
      if (updateError) {
        console.error('Error updating meeting with custom API:', updateError);
        return {
          success: false,
          message: "Failed to reschedule the meeting in our system, though it may have been updated in the external system."
        };
      }
      
      return {
        success: true,
        meetingId: updatedMeeting.id,
        externalMeetingId: externalId,
        meetingTime: updatedMeeting.meeting_time,
        meetingDuration: updatedMeeting.duration,
        message: response.message || "Meeting rescheduled successfully."
      };
    } catch (error) {
      console.error('Error rescheduling meeting with custom API:', error);
      return {
        success: false,
        message: "Error rescheduling meeting with external system."
      };
    }
  }
} 