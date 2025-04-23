import { supabase } from '../../../lib/supabase';
import GoogleCalendarService from './GoogleCalendarService';
import OutlookCalendarService from './OutlookCalendarService';
import CalendlyService from './CalendlyService';
import OAuthTokenManager, { OAuthProviderType } from '../auth/OAuthTokenManager';
import SetmoreClient from './SetmoreService';

export enum SchedulingProviderType {
  INTERNAL = 'internal',
  GOOGLE_CALENDAR = 'google_calendar',
  MICROSOFT_OUTLOOK = 'microsoft_outlook',
  CALENDLY = 'calendly',
  SETMORE = 'setmore',
  SQUIRE = 'squire',
  SQUARE = 'square',
  CUSTOM_API = 'custom_api'
}

interface MeetingInfo {
  title: string;
  description?: string;
  startTime: Date;
  endTime: Date;
  location?: string;
  attendees?: Array<{
    email: string;
    name?: string;
  }>;
  isOnlineMeeting?: boolean;
}

export interface SchedulingProvider {
  id: string;
  company_id: string;
  provider_type: SchedulingProviderType;
  name: string;
  is_active: boolean;
  is_default: boolean;
  config: any;
  field_mapping: any;
  created_at: string;
  updated_at: string;
}

export class SchedulingService {
  private companyId: string;
  private googleCalendarService: GoogleCalendarService;
  private outlookCalendarService: OutlookCalendarService;
  private calendlyService: CalendlyService;
  private setmoreClient: SetmoreClient;

  constructor(companyId: string) {
    this.companyId = companyId;
    this.googleCalendarService = new GoogleCalendarService(companyId);
    this.outlookCalendarService = new OutlookCalendarService(companyId);
    this.calendlyService = new CalendlyService(companyId);
    this.setmoreClient = new SetmoreClient(companyId);
  }

  /**
   * Get all scheduling providers for the company
   */
  async getProviders(): Promise<SchedulingProvider[]> {
    try {
      const { data, error } = await supabase
        .from('scheduling_providers')
        .select('*')
        .eq('company_id', this.companyId);

      if (error) {
        throw error;
      }

      return data || [];
    } catch (error) {
      console.error('Error getting scheduling providers:', error);
      return [];
    }
  }

  /**
   * Get the default scheduling provider for the company
   */
  async getDefaultProvider(): Promise<SchedulingProvider | null> {
    try {
      const { data, error } = await supabase
        .from('scheduling_providers')
        .select('*')
        .eq('company_id', this.companyId)
        .eq('is_default', true)
        .single();

      if (error) {
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error getting default scheduling provider:', error);
      return null;
    }
  }

  /**
   * Set a provider as the default for the company
   */
  async setDefaultProvider(providerId: string): Promise<boolean> {
    try {
      // First, reset all providers to non-default
      const { error: resetError } = await supabase
        .from('scheduling_providers')
        .update({ is_default: false })
        .eq('company_id', this.companyId);

      if (resetError) {
        throw resetError;
      }

      // Then set the selected provider as default
      const { error: updateError } = await supabase
        .from('scheduling_providers')
        .update({ is_default: true })
        .eq('id', providerId)
        .eq('company_id', this.companyId);

      if (updateError) {
        throw updateError;
      }

      return true;
    } catch (error) {
      console.error('Error setting default scheduling provider:', error);
      return false;
    }
  }

  /**
   * Create a meeting using the specified or default provider
   */
  async createMeeting(
    meetingInfo: MeetingInfo,
    providerId?: string
  ): Promise<{ id: string; provider_type: string } | null> {
    try {
      // Determine which provider to use
      let provider: SchedulingProvider | null = null;
      
      if (providerId) {
        // Use the specified provider
        const { data, error } = await supabase
          .from('scheduling_providers')
          .select('*')
          .eq('id', providerId)
          .eq('company_id', this.companyId)
          .single();
          
        if (error) {
          throw error;
        }
        
        provider = data;
      } else {
        // Use the default provider
        provider = await this.getDefaultProvider();
        
        if (!provider) {
          throw new Error('No default scheduling provider configured');
        }
      }
      
      if (!provider.is_active) {
        throw new Error('Selected scheduling provider is not active');
      }
      
      // Create the meeting using the appropriate service
      let externalEventId: string | null = null;
      
      switch (provider.provider_type) {
        case SchedulingProviderType.GOOGLE_CALENDAR:
          const googleEvent = await this.createGoogleCalendarEvent(meetingInfo);
          externalEventId = googleEvent?.id || null;
          break;
          
        case SchedulingProviderType.MICROSOFT_OUTLOOK:
          const outlookEvent = await this.createOutlookCalendarEvent(meetingInfo);
          externalEventId = outlookEvent?.id || null;
          break;
          
        case SchedulingProviderType.INTERNAL:
          // For internal scheduling, we don't need to call an external API
          externalEventId = 'internal-' + new Date().getTime();
          break;
          
        case SchedulingProviderType.CALENDLY:
          // Calendly doesn't allow programmatic event creation
          throw new Error('Cannot create events directly with Calendly provider');
          
        default:
          throw new Error(`Unsupported provider type: ${provider.provider_type}`);
      }
      
      if (!externalEventId) {
        throw new Error('Failed to create external calendar event');
      }
      
      // Create a meeting record in the database
      const { data, error } = await supabase
        .from('meetings')
        .insert({
          company_id: this.companyId,
          title: meetingInfo.title,
          description: meetingInfo.description || '',
          start_time: meetingInfo.startTime.toISOString(),
          end_time: meetingInfo.endTime.toISOString(),
          location: meetingInfo.location || 'Virtual',
          status: 'confirmed',
          provider_type: provider.provider_type,
          provider_id: provider.id,
          calendar_event_id: externalEventId,
          is_online_meeting: meetingInfo.isOnlineMeeting || false
        })
        .select('id')
        .single();
        
      if (error) {
        throw error;
      }
      
      // Create activity for the meeting
      await supabase
        .from('activities')
        .insert({
          company_id: this.companyId,
          activity_type: 'meeting',
          title: `Meeting scheduled: ${meetingInfo.title}`,
          created_at: new Date().toISOString()
        });
      
      return {
        id: data.id,
        provider_type: provider.provider_type
      };
    } catch (error) {
      console.error('Error creating meeting:', error);
      return null;
    }
  }

  /**
   * Create a Google Calendar event
   */
  private async createGoogleCalendarEvent(meetingInfo: MeetingInfo): Promise<{ id: string } | null> {
    const event = {
      summary: meetingInfo.title,
      description: meetingInfo.description || '',
      location: meetingInfo.location,
      start: {
        dateTime: meetingInfo.startTime.toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      end: {
        dateTime: meetingInfo.endTime.toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      attendees: meetingInfo.attendees?.map(attendee => ({
        email: attendee.email,
        name: attendee.name
      }))
    };
    
    return await this.googleCalendarService.createEvent(event);
  }

  /**
   * Create an Outlook Calendar event
   */
  private async createOutlookCalendarEvent(meetingInfo: MeetingInfo): Promise<{ id: string } | null> {
    const event = {
      subject: meetingInfo.title,
      body: {
        contentType: 'text',
        content: meetingInfo.description || ''
      },
      start: {
        dateTime: meetingInfo.startTime.toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      end: {
        dateTime: meetingInfo.endTime.toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      location: meetingInfo.location ? {
        displayName: meetingInfo.location
      } : undefined,
      attendees: meetingInfo.attendees?.map(attendee => ({
        emailAddress: {
          address: attendee.email,
          name: attendee.name
        },
        type: 'required'
      })),
      isOnlineMeeting: meetingInfo.isOnlineMeeting,
      onlineMeetingProvider: meetingInfo.isOnlineMeeting ? 'teamsForBusiness' : undefined
    };
    
    return await this.outlookCalendarService.createEvent(event);
  }

  /**
   * Check provider availability for a specific time range
   */
  async checkAvailability(
    startTime: Date,
    endTime: Date,
    providerId?: string
  ): Promise<boolean> {
    try {
      // Determine which provider to use
      let provider: SchedulingProvider | null = null;
      
      if (providerId) {
        // Use the specified provider
        const { data, error } = await supabase
          .from('scheduling_providers')
          .select('*')
          .eq('id', providerId)
          .eq('company_id', this.companyId)
          .single();
          
        if (error) {
          throw error;
        }
        
        provider = data;
      } else {
        // Use the default provider
        provider = await this.getDefaultProvider();
        
        if (!provider) {
          throw new Error('No default scheduling provider configured');
        }
      }
      
      if (!provider.is_active) {
        throw new Error('Selected scheduling provider is not active');
      }
      
      // Check availability using the appropriate service
      switch (provider.provider_type) {
        case SchedulingProviderType.GOOGLE_CALENDAR:
          const googleAvailability = await this.googleCalendarService.checkAvailability(
            startTime,
            endTime
          );
          return googleAvailability.available;
          
        case SchedulingProviderType.MICROSOFT_OUTLOOK:
          const outlookAvailability = await this.outlookCalendarService.checkAvailability(
            startTime,
            endTime
          );
          return outlookAvailability.available;
          
        case SchedulingProviderType.INTERNAL:
          // For internal scheduling, check our own database
          const { count, error } = await supabase
            .from('meetings')
            .select('id', { count: 'exact' })
            .eq('company_id', this.companyId)
            .eq('status', 'confirmed')
            .or(`start_time.gte.${startTime.toISOString()},end_time.lte.${endTime.toISOString()}`);
            
          if (error) {
            throw error;
          }
          
          return count === 0;
          
        case SchedulingProviderType.CALENDLY:
          // For Calendly, we'd need to check their API
          throw new Error('Availability checking not implemented for Calendly');
          
        default:
          throw new Error(`Unsupported provider type: ${provider.provider_type}`);
      }
    } catch (error) {
      console.error('Error checking availability:', error);
      return false;
    }
  }

  /**
   * Update an existing meeting
   */
  async updateMeeting(
    meetingId: string,
    meetingInfo: MeetingInfo
  ): Promise<boolean> {
    try {
      // Get the meeting details
      const { data: meeting, error: meetingError } = await supabase
        .from('meetings')
        .select('*')
        .eq('id', meetingId)
        .eq('company_id', this.companyId)
        .single();
        
      if (meetingError || !meeting) {
        throw new Error('Meeting not found');
      }
      
      // Update the external calendar event if applicable
      if (meeting.calendar_event_id) {
        switch (meeting.provider_type) {
          case SchedulingProviderType.GOOGLE_CALENDAR:
            const googleEvent = {
              summary: meetingInfo.title,
              description: meetingInfo.description || '',
              location: meetingInfo.location,
              start: {
                dateTime: meetingInfo.startTime.toISOString(),
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
              },
              end: {
                dateTime: meetingInfo.endTime.toISOString(),
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
              },
              attendees: meetingInfo.attendees?.map(attendee => ({
                email: attendee.email,
                name: attendee.name
              }))
            };
            
            await this.googleCalendarService.updateEvent(meeting.calendar_event_id, googleEvent);
            break;
            
          case SchedulingProviderType.MICROSOFT_OUTLOOK:
            const outlookEvent = {
              subject: meetingInfo.title,
              body: {
                contentType: 'text',
                content: meetingInfo.description || ''
              },
              start: {
                dateTime: meetingInfo.startTime.toISOString(),
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
              },
              end: {
                dateTime: meetingInfo.endTime.toISOString(),
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
              },
              location: meetingInfo.location ? {
                displayName: meetingInfo.location
              } : undefined,
              attendees: meetingInfo.attendees?.map(attendee => ({
                emailAddress: {
                  address: attendee.email,
                  name: attendee.name
                },
                type: 'required'
              })),
              isOnlineMeeting: meetingInfo.isOnlineMeeting,
              onlineMeetingProvider: meetingInfo.isOnlineMeeting ? 'teamsForBusiness' : undefined
            };
            
            await this.outlookCalendarService.updateEvent(meeting.calendar_event_id, outlookEvent);
            break;
            
          case SchedulingProviderType.CALENDLY:
            // Cannot update Calendly events programmatically
            console.warn('Cannot update Calendly events programmatically');
            break;
        }
      }
      
      // Update the meeting in our database
      const { error: updateError } = await supabase
        .from('meetings')
        .update({
          title: meetingInfo.title,
          description: meetingInfo.description || '',
          start_time: meetingInfo.startTime.toISOString(),
          end_time: meetingInfo.endTime.toISOString(),
          location: meetingInfo.location || 'Virtual',
          is_online_meeting: meetingInfo.isOnlineMeeting || false,
          updated_at: new Date().toISOString()
        })
        .eq('id', meetingId);
        
      if (updateError) {
        throw updateError;
      }
      
      return true;
    } catch (error) {
      console.error('Error updating meeting:', error);
      return false;
    }
  }

  /**
   * Cancel a meeting
   */
  async cancelMeeting(meetingId: string): Promise<boolean> {
    try {
      // Get the meeting details
      const { data: meeting, error: meetingError } = await supabase
        .from('meetings')
        .select('*')
        .eq('id', meetingId)
        .eq('company_id', this.companyId)
        .single();
        
      if (meetingError || !meeting) {
        throw new Error('Meeting not found');
      }
      
      // Delete the external calendar event if applicable
      if (meeting.calendar_event_id) {
        switch (meeting.provider_type) {
          case SchedulingProviderType.GOOGLE_CALENDAR:
            await this.googleCalendarService.deleteEvent(meeting.calendar_event_id);
            break;
            
          case SchedulingProviderType.MICROSOFT_OUTLOOK:
            await this.outlookCalendarService.deleteEvent(meeting.calendar_event_id);
            break;
            
          case SchedulingProviderType.CALENDLY:
            // Cannot cancel Calendly events programmatically
            console.warn('Cannot cancel Calendly events programmatically');
            break;
        }
      }
      
      // Update the meeting status in our database
      const { error: updateError } = await supabase
        .from('meetings')
        .update({
          status: 'canceled',
          updated_at: new Date().toISOString()
        })
        .eq('id', meetingId);
        
      if (updateError) {
        throw updateError;
      }
      
      return true;
    } catch (error) {
      console.error('Error canceling meeting:', error);
      return false;
    }
  }

  /**
   * Connect a provider by storing the OAuth tokens
   */
  async connectProvider(
    providerType: OAuthProviderType,
    tokenData: {
      accessToken: string;
      refreshToken?: string;
      expiresAt?: Date;
      tokenType?: string;
      scope?: string;
      providerId?: string;
    }
  ): Promise<boolean> {
    try {
      // Special case for Setmore which uses a refresh token from env
      if (providerType === OAuthProviderType.SETMORE) {
        return await this.connectSetmoreProvider();
      }
      
      // Store the OAuth tokens
      const tokenManager = OAuthTokenManager;
      const success = await tokenManager.storeTokens(
        this.companyId,
        providerType,
        tokenData
      );
      
      if (!success) {
        throw new Error('Failed to store OAuth tokens');
      }
      
      // Check if a provider config already exists
      const { data: existingProvider } = await supabase
        .from('scheduling_providers')
        .select('id')
        .eq('company_id', this.companyId)
        .eq('provider_type', this.mapOAuthTypeToProviderType(providerType))
        .single();
        
      if (existingProvider) {
        // Update the existing provider
        const { error } = await supabase
          .from('scheduling_providers')
          .update({
            is_active: true,
            config: {
              connected: true,
              providerName: this.getProviderName(providerType),
              token_expiry: tokenData.expiresAt?.toISOString()
            },
            updated_at: new Date().toISOString()
          })
          .eq('id', existingProvider.id);
          
        if (error) {
          throw error;
        }
      } else {
        // Create a new provider config
        const { error } = await supabase
          .from('scheduling_providers')
          .insert({
            company_id: this.companyId,
            provider_type: this.mapOAuthTypeToProviderType(providerType),
            name: this.getProviderName(providerType),
            is_active: true,
            is_default: false, // Don't automatically set as default
            config: {
              connected: true,
              providerName: this.getProviderName(providerType),
              token_expiry: tokenData.expiresAt?.toISOString()
            }
          });
          
        if (error) {
          throw error;
        }
      }
      
      // Create an activity for the connection
      await supabase
        .from('activities')
        .insert({
          company_id: this.companyId,
          activity_type: 'system',
          title: `Connected ${this.getProviderName(providerType)} scheduling`,
          created_at: new Date().toISOString()
        });
      
      return true;
    } catch (error) {
      console.error('Error connecting provider:', error);
      return false;
    }
  }

  /**
   * Disconnect a provider by removing the OAuth tokens
   */
  async disconnectProvider(providerType: OAuthProviderType): Promise<boolean> {
    try {
      // Delete the OAuth tokens
      const tokenManager = OAuthTokenManager;
      const success = await tokenManager.deleteTokens(
        this.companyId,
        providerType
      );
      
      if (!success) {
        throw new Error('Failed to delete OAuth tokens');
      }
      
      // Update the provider config
      const { error } = await supabase
        .from('scheduling_providers')
        .update({
          is_active: false,
          config: {
            connected: false
          },
          updated_at: new Date().toISOString()
        })
        .eq('company_id', this.companyId)
        .eq('provider_type', this.mapOAuthTypeToProviderType(providerType));
        
      if (error) {
        throw error;
      }
      
      // Create an activity for the disconnection
      await supabase
        .from('activities')
        .insert({
          company_id: this.companyId,
          activity_type: 'system',
          title: `Disconnected ${this.getProviderName(providerType)} scheduling`,
          created_at: new Date().toISOString()
        });
      
      return true;
    } catch (error) {
      console.error('Error disconnecting provider:', error);
      return false;
    }
  }

  /**
   * Map OAuth provider type to scheduling provider type
   */
  private mapOAuthTypeToProviderType(oauthType: OAuthProviderType): SchedulingProviderType {
    switch (oauthType) {
      case OAuthProviderType.GOOGLE_CALENDAR:
        return SchedulingProviderType.GOOGLE_CALENDAR;
      case OAuthProviderType.SETMORE:
        return SchedulingProviderType.SETMORE;
      case OAuthProviderType.SQUIRE:
        return SchedulingProviderType.SQUIRE;
      case OAuthProviderType.OUTLOOK:
        return SchedulingProviderType.MICROSOFT_OUTLOOK;
      case OAuthProviderType.CALENDLY:
        return SchedulingProviderType.CALENDLY;
      case OAuthProviderType.SQUARE:
        return SchedulingProviderType.SQUARE;
      default:
        throw new Error(`Unsupported OAuth provider type: ${oauthType}`);
    }
  }

  /**
   * Get a human-readable provider name
   */
  private getProviderName(providerType: OAuthProviderType): string {
    switch (providerType) {
      case OAuthProviderType.GOOGLE_CALENDAR:
        return 'Google Calendar';
      case OAuthProviderType.SETMORE:
        return 'Setmore';
      case OAuthProviderType.SQUIRE:
        return 'Squire';
      case OAuthProviderType.OUTLOOK:
        return 'Microsoft Outlook';
      case OAuthProviderType.CALENDLY:
        return 'Calendly';
      case OAuthProviderType.SQUARE:
        return 'Square';
      default:
        return 'Unknown Provider';
    }
  }

  /**
   * Connect Setmore provider using refresh token
   */
  private async connectSetmoreProvider(): Promise<boolean> {
    try {
      // Get the refresh token from environment variables
      const refreshToken = process.env.EXPO_PUBLIC_SETMORE_REFRESH_TOKEN;
      if (!refreshToken) {
        console.error('Setmore refresh token not found in environment variables');
        return false;
      }

      // Use the refresh token to get an access token
      const setmoreClient = new SetmoreClient(this.companyId);
      
      // This will automatically refresh and store the token
      await setmoreClient.getAccessToken();
      
      // Check if we already have a provider record
      const { data: existingProvider } = await supabase
        .from('scheduling_providers')
        .select('id')
        .eq('company_id', this.companyId)
        .eq('provider_type', SchedulingProviderType.SETMORE)
        .single();
      
      if (existingProvider) {
        // Update the existing provider
        await supabase
          .from('scheduling_providers')
          .update({
            is_active: true,
            config: {
              connected: true,
              refreshToken: refreshToken
            },
            updated_at: new Date().toISOString()
          })
          .eq('id', existingProvider.id);
      } else {
        // Create a new provider
        await supabase
          .from('scheduling_providers')
          .insert({
            company_id: this.companyId,
            provider_type: SchedulingProviderType.SETMORE,
            name: 'Setmore',
            is_active: true,
            is_default: false,
            config: {
              connected: true,
              refreshToken: refreshToken
            },
            field_mapping: {
              title: 'label',
              description: 'comment',
              location: 'location'
            }
          });
      }
      
      return true;
    } catch (error) {
      console.error('Error connecting Setmore provider:', error);
      return false;
    }
  }
}

export default SchedulingService; 