import OAuthTokenManager, { OAuthProviderType, OAuthTokenData } from '../auth/OAuthTokenManager';

// Define necessary interfaces
interface OutlookCalendarEvent {
  subject: string;
  body?: {
    contentType: string;
    content: string;
  };
  start: {
    dateTime: string;
    timeZone: string;
  };
  end: {
    dateTime: string;
    timeZone: string;
  };
  location?: {
    displayName: string;
  };
  attendees?: Array<{
    emailAddress: {
      address: string;
      name?: string;
    };
    type: 'required' | 'optional';
  }>;
  isOnlineMeeting?: boolean;
  onlineMeetingProvider?: 'teamsForBusiness';
}

interface TimeSlot {
  start: Date;
  end: Date;
}

interface AvailabilityCheckResult {
  available: boolean;
  busySlots: TimeSlot[];
}

export class OutlookCalendarService {
  private companyId: string;
  private baseUrl = 'https://graph.microsoft.com/v1.0';
  private tokenManager = OAuthTokenManager;

  constructor(companyId: string) {
    this.companyId = companyId;
  }

  /**
   * Checks if Outlook Calendar is connected for this company
   */
  async isConnected(): Promise<boolean> {
    const tokens = await this.tokenManager.getTokens(
      this.companyId,
      OAuthProviderType.OUTLOOK
    );
    return tokens !== null;
  }

  /**
   * Get the access token, refreshing if necessary
   */
  private async getAccessToken(): Promise<string | null> {
    try {
      const tokens = await this.tokenManager.getTokens(
        this.companyId, 
        OAuthProviderType.OUTLOOK
      );

      if (!tokens) {
        console.error('No Outlook tokens found for company', this.companyId);
        return null;
      }

      // Check if token is expired and needs refreshing
      if (this.tokenManager.isTokenExpired(tokens) && tokens.refreshToken) {
        const newTokens = await this.refreshAccessToken(tokens.refreshToken);
        if (newTokens) {
          await this.tokenManager.storeTokens(
            this.companyId,
            OAuthProviderType.OUTLOOK,
            newTokens
          );
          return newTokens.accessToken;
        }
        return null;
      }

      return tokens.accessToken;
    } catch (error) {
      console.error('Error getting access token:', error);
      return null;
    }
  }

  /**
   * Refresh the access token using the refresh token
   */
  private async refreshAccessToken(refreshToken: string): Promise<OAuthTokenData | null> {
    try {
      // Note: This would typically call your backend API to handle the refresh token flow
      // directly from the client for security reasons
      
      // For illustration purposes - in production, move this to a backend API
      const tokenEndpoint = 'https://login.microsoftonline.com/common/oauth2/v2.0/token';
      
      const formData = new URLSearchParams({
        client_id: process.env.EXPO_PUBLIC_OUTLOOK_CLIENT_ID || '',
        client_secret: process.env.EXPO_PUBLIC_OUTLOOK_CLIENT_SECRET || '',
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
        scope: 'Calendars.ReadWrite offline_access'
      });

      const response = await fetch(tokenEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: formData.toString()
      });

      if (!response.ok) {
        throw new Error(`Token refresh failed: ${response.statusText}`);
      }

      const data = await response.json();
      
      // Calculate expiration
      const expiresInSeconds = data.expires_in || 3600;
      const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);
      
      return {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt,
        tokenType: data.token_type,
        scope: data.scope
      };
    } catch (error) {
      console.error('Error refreshing token:', error);
      return null;
    }
  }

  /**
   * Create a new event in Outlook Calendar
   */
  async createEvent(event: OutlookCalendarEvent): Promise<{ id: string } | null> {
    try {
      const accessToken = await this.getAccessToken();
      if (!accessToken) {
        throw new Error('No access token available');
      }

      const response = await fetch(`${this.baseUrl}/me/events`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(event)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Failed to create event: ${JSON.stringify(errorData)}`);
      }

      const data = await response.json();
      return { id: data.id };
    } catch (error) {
      console.error('Error creating Outlook Calendar event:', error);
      return null;
    }
  }

  /**
   * Check availability for a specific time range
   */
  async checkAvailability(
    startTime: Date,
    endTime: Date
  ): Promise<AvailabilityCheckResult> {
    try {
      const accessToken = await this.getAccessToken();
      if (!accessToken) {
        throw new Error('No access token available');
      }

      // Format dates for Microsoft Graph API
      const startTimeStr = startTime.toISOString();
      const endTimeStr = endTime.toISOString();

      // Get events in the specified time range
      const response = await fetch(
        `${this.baseUrl}/me/calendar/calendarView?startDateTime=${startTimeStr}&endDateTime=${endTimeStr}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Failed to check availability: ${JSON.stringify(errorData)}`);
      }

      const data = await response.json();
      const busySlots: TimeSlot[] = [];
      
      if (data.value && Array.isArray(data.value)) {
        data.value.forEach((event: any) => {
          if (event.showAs === 'busy' || event.showAs === 'oof' || event.showAs === 'tentative') {
            busySlots.push({
              start: new Date(event.start.dateTime + 'Z'),
              end: new Date(event.end.dateTime + 'Z')
            });
          }
        });
      }

      return {
        available: busySlots.length === 0,
        busySlots
      };
    } catch (error) {
      console.error('Error checking Outlook Calendar availability:', error);
      return {
        available: false,
        busySlots: []
      };
    }
  }

  /**
   * Update an existing event
   */
  async updateEvent(eventId: string, event: OutlookCalendarEvent): Promise<boolean> {
    try {
      const accessToken = await this.getAccessToken();
      if (!accessToken) {
        throw new Error('No access token available');
      }

      const response = await fetch(`${this.baseUrl}/me/events/${eventId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(event)
      });

      return response.ok;
    } catch (error) {
      console.error('Error updating Outlook Calendar event:', error);
      return false;
    }
  }

  /**
   * Delete an event
   */
  async deleteEvent(eventId: string): Promise<boolean> {
    try {
      const accessToken = await this.getAccessToken();
      if (!accessToken) {
        throw new Error('No access token available');
      }

      const response = await fetch(`${this.baseUrl}/me/events/${eventId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      return response.ok;
    } catch (error) {
      console.error('Error deleting Outlook Calendar event:', error);
      return false;
    }
  }
}

export default OutlookCalendarService; 