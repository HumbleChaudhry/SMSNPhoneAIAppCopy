import OAuthTokenManager, { OAuthProviderType, OAuthTokenData } from '../auth/OAuthTokenManager';
import { supabase } from '../../../lib/supabase';

interface CalendlyEventType {
  uri: string;
  name: string;
  duration: number;
  slug: string;
}

interface CalendlyScheduledEvent {
  uri: string;
  name: string;
  status: 'active' | 'canceled';
  start_time: string;
  end_time: string;
  location: {
    type: string;
    location?: string;
  };
  invitees_counter: {
    total: number;
    active: number;
    limit: number;
  };
  created_at: string;
  updated_at: string;
}

interface WebhookPayload {
  event: string; // e.g. "invitee.created", "invitee.canceled"
  payload: {
    event_type: CalendlyEventType;
    event: CalendlyScheduledEvent;
    invitee: {
      email: string;
      name: string;
      timezone: string;
      uuid: string;
    };
    questions_and_answers: Array<{
      question: string;
      answer: string;
    }>;
  };
}

export class CalendlyService {
  private companyId: string;
  private baseUrl = 'https://api.calendly.com';
  private tokenManager = OAuthTokenManager;

  constructor(companyId: string) {
    this.companyId = companyId;
  }

  /**
   * Checks if Calendly is connected for this company
   */
  async isConnected(): Promise<boolean> {
    const tokens = await this.tokenManager.getTokens(
      this.companyId,
      OAuthProviderType.CALENDLY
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
        OAuthProviderType.CALENDLY
      );

      if (!tokens) {
        console.error('No Calendly tokens found for company', this.companyId);
        return null;
      }

      // Check if token is expired and needs refreshing
      if (this.tokenManager.isTokenExpired(tokens) && tokens.refreshToken) {
        const newTokens = await this.refreshAccessToken(tokens.refreshToken);
        if (newTokens) {
          await this.tokenManager.storeTokens(
            this.companyId,
            OAuthProviderType.CALENDLY,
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
      const tokenEndpoint = 'https://auth.calendly.com/oauth/token';
      
      const formData = new URLSearchParams({
        client_id: process.env.EXPO_PUBLIC_CALENDLY_CLIENT_ID || '',
        client_secret: process.env.EXPO_PUBLIC_CALENDLY_CLIENT_SECRET || '',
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
   * Get the current user's info
   */
  async getCurrentUser(): Promise<any | null> {
    try {
      const accessToken = await this.getAccessToken();
      if (!accessToken) {
        throw new Error('No access token available');
      }

      const response = await fetch(`${this.baseUrl}/users/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to get user: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting Calendly user:', error);
      return null;
    }
  }

  /**
   * Get the user's event types (booking pages)
   */
  async getEventTypes(): Promise<CalendlyEventType[] | null> {
    try {
      const accessToken = await this.getAccessToken();
      if (!accessToken) {
        throw new Error('No access token available');
      }

      const user = await this.getCurrentUser();
      if (!user || !user.resource) {
        throw new Error('Could not get current user');
      }

      const response = await fetch(`${this.baseUrl}/event_types?user=${user.resource.uri}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to get event types: ${response.statusText}`);
      }

      const data = await response.json();
      return data.collection;
    } catch (error) {
      console.error('Error getting Calendly event types:', error);
      return null;
    }
  }

  /**
   * Get scheduled events within a date range
   */
  async getScheduledEvents(
    startTime: Date,
    endTime: Date
  ): Promise<CalendlyScheduledEvent[] | null> {
    try {
      const accessToken = await this.getAccessToken();
      if (!accessToken) {
        throw new Error('No access token available');
      }

      const user = await this.getCurrentUser();
      if (!user || !user.resource) {
        throw new Error('Could not get current user');
      }

      // Format dates for Calendly API
      const minStartTime = startTime.toISOString();
      const maxStartTime = endTime.toISOString();

      const response = await fetch(
        `${this.baseUrl}/scheduled_events?user=${user.resource.uri}&min_start_time=${minStartTime}&max_start_time=${maxStartTime}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${accessToken}`
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to get scheduled events: ${response.statusText}`);
      }

      const data = await response.json();
      return data.collection;
    } catch (error) {
      console.error('Error getting Calendly scheduled events:', error);
      return null;
    }
  }

  /**
   * Create a webhook subscription for Calendly events
   */
  async createWebhook(callbackUrl: string): Promise<{ uuid: string } | null> {
    try {
      const accessToken = await this.getAccessToken();
      if (!accessToken) {
        throw new Error('No access token available');
      }

      const user = await this.getCurrentUser();
      if (!user || !user.resource) {
        throw new Error('Could not get current user');
      }

      const response = await fetch(`${this.baseUrl}/webhook_subscriptions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          url: callbackUrl,
          events: [
            'invitee.created',
            'invitee.canceled'
          ],
          user: user.resource.uri,
          scope: 'user'
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Failed to create webhook: ${JSON.stringify(errorData)}`);
      }

      const data = await response.json();
      return { uuid: data.resource.uuid };
    } catch (error) {
      console.error('Error creating Calendly webhook:', error);
      return null;
    }
  }

  /**
   * Delete a webhook subscription
   */
  async deleteWebhook(webhookUuid: string): Promise<boolean> {
    try {
      const accessToken = await this.getAccessToken();
      if (!accessToken) {
        throw new Error('No access token available');
      }

      const response = await fetch(`${this.baseUrl}/webhook_subscriptions/${webhookUuid}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      return response.ok;
    } catch (error) {
      console.error('Error deleting Calendly webhook:', error);
      return false;
    }
  }

  /**
   * Process a webhook event from Calendly
   */
  async processWebhookEvent(payload: WebhookPayload): Promise<boolean> {
    try {
      if (!payload || !payload.event || !payload.payload) {
        console.error('Invalid webhook payload');
        return false;
      }

      const eventType = payload.event;
      const eventData = payload.payload;

      // Get the company ID from the provider configuration
      // This would need to be determined from the webhook request or context
      if (!this.companyId) {
        console.error('Company ID not available in webhook context');
        return false;
      }

      switch (eventType) {
        case 'invitee.created':
          // A new booking was created
          await this.handleNewBooking(eventData);
          break;
        case 'invitee.canceled':
          // A booking was canceled
          await this.handleCanceledBooking(eventData);
          break;
        default:
          console.log(`Unhandled Calendly webhook event type: ${eventType}`);
      }

      return true;
    } catch (error) {
      console.error('Error processing Calendly webhook:', error);
      return false;
    }
  }

  /**
   * Handle a new booking event from Calendly
   */
  private async handleNewBooking(eventData: any): Promise<void> {
    try {
      // Extract relevant information from the event data
      const { event, invitee, questions_and_answers } = eventData;

      // Create a meeting record in the database
      const { error } = await supabase.from('meetings').insert({
        company_id: this.companyId,
        title: event.name,
        description: 'Calendly booking',
        start_time: event.start_time,
        end_time: event.end_time,
        location: event.location?.location || 'Virtual',
        attendee_name: invitee.name,
        attendee_email: invitee.email,
        status: 'confirmed',
        provider_type: 'calendly',
        provider_event_id: event.uri.split('/').pop(),
        calendar_event_id: event.uri
      });

      if (error) {
        throw error;
      }

      // Create an activity for this event
      await supabase.from('activities').insert({
        company_id: this.companyId,
        activity_type: 'meeting',
        title: `New Calendly booking: ${event.name} with ${invitee.name}`,
        created_at: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error handling new Calendly booking:', error);
    }
  }

  /**
   * Handle a canceled booking event from Calendly
   */
  private async handleCanceledBooking(eventData: any): Promise<void> {
    try {
      // Extract relevant information from the event data
      const { event, invitee } = eventData;
      const eventId = event.uri.split('/').pop();

      // Update the meeting status in the database
      const { error } = await supabase
        .from('meetings')
        .update({ status: 'canceled' })
        .eq('provider_event_id', eventId)
        .eq('company_id', this.companyId);

      if (error) {
        throw error;
      }

      // Create an activity for this cancellation
      await supabase.from('activities').insert({
        company_id: this.companyId,
        activity_type: 'meeting',
        title: `Calendly booking canceled: ${event.name} with ${invitee.name}`,
        created_at: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error handling canceled Calendly booking:', error);
    }
  }
}

export default CalendlyService; 