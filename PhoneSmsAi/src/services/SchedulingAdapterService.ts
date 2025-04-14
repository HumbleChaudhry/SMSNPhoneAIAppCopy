import { supabase } from '../../lib/supabase';

/**
 * External scheduling provider types
 */
export enum SchedulingProviderType {
  INTERNAL = 'internal', // Our native system
  GOOGLE_CALENDAR = 'google_calendar',
  MICROSOFT_OUTLOOK = 'microsoft_outlook',
  CALENDLY = 'calendly',
  ACUITY = 'acuity',
  CUSTOM_API = 'custom_api'
}

/**
 * Provider configuration interface
 */
export interface SchedulingProviderConfig {
  id: string;
  companyId: string;
  providerType: SchedulingProviderType;
  name: string;
  isActive: boolean;
  isDefault: boolean;
  // Authentication and configuration information
  config: {
    apiKey?: string;
    refreshToken?: string;
    accessToken?: string;
    expiresAt?: string;
    webhookUrl?: string;
    apiEndpoint?: string;
    calendarId?: string;
    // For custom API implementations
    availabilityEndpoint?: string;
    bookingEndpoint?: string;
    cancellationEndpoint?: string;
    rescheduleEndpoint?: string;
    authHeader?: string;
    headers?: Record<string, string>;
  };
  // Mapping between our fields and external API fields
  fieldMapping?: {
    clientName?: string;
    clientEmail?: string;
    clientPhone?: string;
    startTime?: string;
    endTime?: string;
    duration?: string;
    meetingType?: string;
    notes?: string;
    location?: string;
    [key: string]: string | undefined;
  };
  createdAt: string;
  updatedAt: string;
}

/**
 * Base time slot interface
 */
export interface TimeSlot {
  startTime: Date;
  endTime: Date;
}

/**
 * Result of an availability check
 */
export interface AvailabilityResult {
  available: boolean;
  suggestedSlots?: TimeSlot[];
  message: string;
}

/**
 * Result of scheduling a meeting
 */
export interface SchedulingResult {
  success: boolean;
  meetingId?: string;
  externalMeetingId?: string; // ID from external system
  meetingTime?: string;
  meetingDuration?: number;
  message: string;
}

/**
 * Parameters for scheduling a meeting
 */
export interface SchedulingParams {
  clientId: string;
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  companyId: string;
  meetingTypeId: string;
  startTime: Date;
  duration: number;
  title: string;
  description?: string;
  isVirtual?: boolean;
  location?: string;
}

/**
 * Base scheduling provider interface
 */
export interface SchedulingProvider {
  getProviderName(): string;
  getProviderType(): SchedulingProviderType;
  checkAvailability(companyId: string, startTime: Date, endTime: Date, duration: number): Promise<AvailabilityResult>;
  scheduleMeeting(params: SchedulingParams): Promise<SchedulingResult>;
  cancelMeeting(meetingId: string, externalMeetingId?: string): Promise<boolean>;
  rescheduleMeeting(meetingId: string, newStartTime: Date, newDuration?: number, externalMeetingId?: string): Promise<SchedulingResult>;
}

/**
 * Implementation of the internal scheduling provider
 */
class InternalSchedulingProvider implements SchedulingProvider {
  getProviderName(): string {
    return "Internal Scheduling System";
  }

  getProviderType(): SchedulingProviderType {
    return SchedulingProviderType.INTERNAL;
  }

  async checkAvailability(companyId: string, startTime: Date, endTime: Date, duration: number): Promise<AvailabilityResult> {
    try {
      // Get unavailable dates
      const { data: unavailableDatesData, error: unavailableDatesError } = await supabase
        .from('unavailable_dates')
        .select('*')
        .eq('company_id', companyId)
        .gte('date', startTime.toISOString().split('T')[0])
        .lte('date', endTime.toISOString().split('T')[0]);
      
      if (unavailableDatesError) {
        console.error('Error fetching unavailable dates:', unavailableDatesError);
        return {
          available: false,
          message: "Error checking availability."
        };
      }

      // Check if date is unavailable
      const dateStr = startTime.toISOString().split('T')[0];
      const isUnavailableDate = unavailableDatesData?.some(d => d.date === dateStr);
      
      if (isUnavailableDate) {
        return {
          available: false,
          message: "The selected date is unavailable."
        };
      }
      
      // Check for overlapping meetings
      const { data: existingMeetings, error: meetingsError } = await supabase
        .from('meetings')
        .select('*')
        .eq('company_id', companyId)
        .eq('status', 'scheduled')
        .lte('meeting_time', endTime.toISOString())
        .gt('meeting_time', startTime.toISOString());
      
      if (meetingsError) {
        console.error('Error fetching existing meetings:', meetingsError);
        return {
          available: false,
          message: "Error checking availability."
        };
      }

      const hasOverlappingMeeting = existingMeetings?.length > 0;
      
      return {
        available: !hasOverlappingMeeting,
        message: hasOverlappingMeeting 
          ? "There is already a booking at this time." 
          : "The requested time is available."
      };
    } catch (error) {
      console.error('Error in checkAvailability:', error);
      return {
        available: false,
        message: "Error checking availability."
      };
    }
  }

  async scheduleMeeting(params: SchedulingParams): Promise<SchedulingResult> {
    try {
      // Create the meeting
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
      
      return {
        success: true,
        meetingId: meetingData.id,
        meetingTime: meetingData.meeting_time,
        meetingDuration: meetingData.duration,
        message: `Meeting scheduled successfully.`
      };
    } catch (error) {
      console.error('Error in scheduleMeeting:', error);
      return {
        success: false,
        message: "Error scheduling meeting."
      };
    }
  }

  async cancelMeeting(meetingId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('meetings')
        .update({ status: 'cancelled' })
        .eq('id', meetingId);
        
      return !error;
    } catch (error) {
      console.error('Error in cancelMeeting:', error);
      return false;
    }
  }

  async rescheduleMeeting(meetingId: string, newStartTime: Date, newDuration?: number): Promise<SchedulingResult> {
    try {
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
      
      // Update the meeting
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
        console.error('Error updating meeting:', updateError);
        return {
          success: false,
          message: "Failed to reschedule the meeting."
        };
      }
      
      return {
        success: true,
        meetingId: updatedMeeting.id,
        meetingTime: updatedMeeting.meeting_time,
        meetingDuration: updatedMeeting.duration,
        message: "Meeting rescheduled successfully."
      };
    } catch (error) {
      console.error('Error in rescheduleMeeting:', error);
      return {
        success: false,
        message: "Error rescheduling meeting."
      };
    }
  }
}

/**
 * Factory for creating scheduling provider instances
 */
export class SchedulingProviderFactory {
  /**
   * Get all registered providers for a company
   */
  static async getProvidersForCompany(companyId: string): Promise<SchedulingProviderConfig[]> {
    try {
      const { data, error } = await supabase
        .from('scheduling_providers')
        .select('*')
        .eq('company_id', companyId)
        .eq('is_active', true);
        
      if (error) {
        console.error('Error fetching scheduling providers:', error);
        return [];
      }
      
      return data || [];
    } catch (error) {
      console.error('Error in getProvidersForCompany:', error);
      return [];
    }
  }
  
  /**
   * Get the default provider for a company
   */
  static async getDefaultProviderForCompany(companyId: string): Promise<SchedulingProviderConfig | null> {
    try {
      const { data, error } = await supabase
        .from('scheduling_providers')
        .select('*')
        .eq('company_id', companyId)
        .eq('is_active', true)
        .eq('is_default', true)
        .single();
        
      if (error) {
        console.error('Error fetching default scheduling provider:', error);
        // Fallback to internal provider if no default is set
        return {
          id: 'internal',
          companyId,
          providerType: SchedulingProviderType.INTERNAL,
          name: 'Internal Scheduling System',
          isActive: true,
          isDefault: true,
          config: {},
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
      }
      
      return data;
    } catch (error) {
      console.error('Error in getDefaultProviderForCompany:', error);
      return null;
    }
  }
  
  /**
   * Create a provider instance based on its type
   */
  static createProviderInstance(config: SchedulingProviderConfig): SchedulingProvider {
    switch (config.providerType) {
      case SchedulingProviderType.INTERNAL:
        return new InternalSchedulingProvider();
        
      case SchedulingProviderType.GOOGLE_CALENDAR:
        // Dynamically import to avoid circular dependencies
        const { GoogleCalendarProvider } = require('./GoogleCalendarProvider');
        return new GoogleCalendarProvider({
          apiKey: config.config.apiKey,
          accessToken: config.config.accessToken,
          refreshToken: config.config.refreshToken,
          calendarId: config.config.calendarId
        });
        
      case SchedulingProviderType.MICROSOFT_OUTLOOK:
        // Microsoft Outlook provider would be implemented similarly
        // For now, just fall back to internal provider
        console.warn('Microsoft Outlook provider not yet implemented, using internal provider');
        return new InternalSchedulingProvider();
        
      case SchedulingProviderType.CALENDLY:
        // Calendly provider would be implemented similarly
        // For now, just fall back to internal provider
        console.warn('Calendly provider not yet implemented, using internal provider');
        return new InternalSchedulingProvider();
        
      case SchedulingProviderType.CUSTOM_API:
        // Dynamically import to avoid circular dependencies
        const { CustomApiProvider } = require('./CustomApiProvider');
        return new CustomApiProvider({
          apiEndpoint: config.config.apiEndpoint,
          availabilityEndpoint: config.config.availabilityEndpoint,
          bookingEndpoint: config.config.bookingEndpoint,
          cancellationEndpoint: config.config.cancellationEndpoint,
          rescheduleEndpoint: config.config.rescheduleEndpoint,
          apiKey: config.config.apiKey,
          headers: config.config.headers,
          fieldMapping: config.fieldMapping
        });
        
      default:
        console.warn(`Unknown provider type: ${config.providerType}, using internal provider`);
        return new InternalSchedulingProvider();
    }
  }
}

/**
 * Main service for managing scheduling across different providers
 */
export class SchedulingAdapterService {
  private static async getProvider(companyId: string): Promise<SchedulingProvider> {
    const defaultProvider = await SchedulingProviderFactory.getDefaultProviderForCompany(companyId);
    
    if (!defaultProvider) {
      // Fallback to internal provider
      return new InternalSchedulingProvider();
    }
    
    return SchedulingProviderFactory.createProviderInstance(defaultProvider);
  }
  
  static async checkAvailability(
    companyId: string,
    startTime: Date,
    endTime: Date,
    duration: number
  ): Promise<AvailabilityResult> {
    const provider = await this.getProvider(companyId);
    return provider.checkAvailability(companyId, startTime, endTime, duration);
  }
  
  static async scheduleMeeting(params: SchedulingParams): Promise<SchedulingResult> {
    const provider = await this.getProvider(params.companyId);
    return provider.scheduleMeeting(params);
  }
  
  static async cancelMeeting(
    companyId: string,
    meetingId: string,
    externalMeetingId?: string
  ): Promise<boolean> {
    const provider = await this.getProvider(companyId);
    return provider.cancelMeeting(meetingId, externalMeetingId);
  }
  
  static async rescheduleMeeting(
    companyId: string,
    meetingId: string,
    newStartTime: Date,
    newDuration?: number,
    externalMeetingId?: string
  ): Promise<SchedulingResult> {
    const provider = await this.getProvider(companyId);
    return provider.rescheduleMeeting(meetingId, newStartTime, newDuration, externalMeetingId);
  }
} 