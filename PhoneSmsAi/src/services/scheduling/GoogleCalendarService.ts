import { supabase } from '../../../lib/supabase';
import OAuthTokenManager, { OAuthProviderType, OAuthTokenData } from '../auth/OAuthTokenManager';

// Define necessary interfaces
interface GoogleCalendarEvent {
  summary: string;
  description?: string;
  location?: string;
  start: {
    dateTime: string;
    timeZone?: string;
  };
  end: {
    dateTime: string;
    timeZone?: string;
  };
  attendees?: Array<{
    email: string;
    name?: string;
  }>;
  conferenceData?: any;
}

interface TimeSlot {
  start: Date;
  end: Date;
}

interface AvailabilityCheckResult {
  available: boolean;
  busySlots: TimeSlot[];
}

export class GoogleCalendarService {
  private companyId: string;
  private baseUrl = 'https://www.googleapis.com/calendar/v3';
  private tokenManager = OAuthTokenManager;

  constructor(companyId: string) {
    this.companyId = companyId;
  }

  /**
   * Checks if Google Calendar is connected for this company
   */
  async isConnected(): Promise<boolean> {
    const tokens = await this.tokenManager.getTokens(
      this.companyId,
      OAuthProviderType.GOOGLE_CALENDAR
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
        OAuthProviderType.GOOGLE_CALENDAR
      );

      if (!tokens) {
        console.error('No Google Calendar tokens found for company', this.companyId);
        return null;
      }

      // Check if token is expired and needs refreshing
      if (this.tokenManager.isTokenExpired(tokens) && tokens.refreshToken) {
        const newTokens = await this.refreshAccessToken(tokens.refreshToken);
        if (newTokens) {
          await this.tokenManager.storeTokens(
            this.companyId,
            OAuthProviderType.GOOGLE_CALENDAR,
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
      const tokenEndpoint = 'https://oauth2.googleapis.com/token';
      
      const formData = new URLSearchParams({
        client_id: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '',
        client_secret: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_SECRET || '',
        refresh_token: refreshToken,
        grant_type: 'refresh_token'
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
        refreshToken, // Keep the same refresh token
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
   * Create a new event in Google Calendar
   */
  async createEvent(event: GoogleCalendarEvent): Promise<{ id: string } | null> {
    try {
      const accessToken = await this.getAccessToken();
      if (!accessToken) {
        throw new Error('No access token available');
      }

      const response = await fetch(`${this.baseUrl}/calendars/primary/events`, {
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
      console.error('Error creating Google Calendar event:', error);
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

      const response = await fetch(`${this.baseUrl}/freeBusy`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          timeMin: startTime.toISOString(),
          timeMax: endTime.toISOString(),
          items: [{ id: 'primary' }]
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Failed to check availability: ${JSON.stringify(errorData)}`);
      }

      const data = await response.json();
      const busySlots: TimeSlot[] = [];
      
      if (data.calendars && data.calendars.primary && data.calendars.primary.busy) {
        data.calendars.primary.busy.forEach((busy: any) => {
          busySlots.push({
            start: new Date(busy.start),
            end: new Date(busy.end)
          });
        });
      }

      return {
        available: busySlots.length === 0,
        busySlots
      };
    } catch (error) {
      console.error('Error checking Google Calendar availability:', error);
      return {
        available: false,
        busySlots: []
      };
    }
  }

  /**
   * Update an existing event
   */
  async updateEvent(eventId: string, event: GoogleCalendarEvent): Promise<boolean> {
    try {
      const accessToken = await this.getAccessToken();
      if (!accessToken) {
        throw new Error('No access token available');
      }

      const response = await fetch(`${this.baseUrl}/calendars/primary/events/${eventId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(event)
      });

      return response.ok;
    } catch (error) {
      console.error('Error updating Google Calendar event:', error);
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

      const response = await fetch(`${this.baseUrl}/calendars/primary/events/${eventId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      return response.ok;
    } catch (error) {
      console.error('Error deleting Google Calendar event:', error);
      return false;
    }
  }
}

export default GoogleCalendarService;