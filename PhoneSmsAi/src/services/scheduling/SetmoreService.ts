import { OAuthTokenManager, OAuthProviderType } from '../auth/OAuthTokenManager';
import { EXPO_PUBLIC_SETMORE_REFRESH_TOKEN } from '@env';

// Interfaces for Setmore API responses
export interface SetmoreService {
  key: string;
  service_name: string;
  staff_keys: string[];
  duration: number;
  buffer_duration?: number;
  cost: number;
  currency: string;
  image_url?: string;
  description?: string;
}

export interface SetmoreServiceCategory {
  key: string;
  categoryName: string;
  serviceIdList: string[];
}

export interface SetmoreStaff {
  key: string;
  first_name: string;
  last_name: string;
  email_id: string;
  country_code?: string;
  work_phone?: string;
  image_url?: string;
  comment?: string;
}

export interface SetmoreTimeSlot {
  slot: string;
}

export interface SetmoreCustomer {
  key?: string;
  first_name: string;
  last_name?: string;
  email_id?: string;
  country_code?: string;
  cell_phone?: string;
  work_phone?: string;
  home_phone?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  image_url?: string;
  comment?: string;
  additional_fields?: Record<string, string>;
}

export interface SetmoreAppointment {
  key?: string;
  start_time: string;
  end_time: string;
  duration?: number;
  staff_key: string;
  service_key: string;
  customer_key: string;
  cost?: number;
  currency?: string;
  comment?: string;
  label?: string;
}

export class SetmoreClient {
  private baseUrl = 'https://developer.setmore.com/api/v1';
  private tokenManager: OAuthTokenManager;
  private companyId: string;
  private refreshToken: string | null = null;
  private accessToken: string | null = null;

  constructor(companyId: string, refreshToken?: string) {
    this.companyId = companyId;
    this.tokenManager = new OAuthTokenManager();
    // If a specific refresh token is provided, use it; otherwise, use the environment variable
    this.refreshToken = refreshToken || EXPO_PUBLIC_SETMORE_REFRESH_TOKEN || null;
  }

  /**
   * Set the refresh token for the client
   */
  setRefreshToken(refreshToken: string) {
    this.refreshToken = refreshToken;
    this.accessToken = null; // Clear any existing access token
  }

  /**
   * Get a valid access token, refreshing if necessary
   */
  private async getAccessToken(): Promise<string> {
    try {
      // If we already have a token, return it
      if (this.accessToken) {
        return this.accessToken;
      }

      // Check if we have a refresh token
      if (!this.refreshToken) {
        throw new Error('No Setmore refresh token available');
      }

      // Try to get token from database
      const storedToken = await this.tokenManager.getTokens(this.companyId, OAuthProviderType.SETMORE);
      if (storedToken?.accessToken) {
        this.accessToken = storedToken.accessToken;
        return storedToken.accessToken;
      }

      // If no token found, refresh using the refresh token
      return await this.refreshAccessToken();
    } catch (error) {
      console.error('Error getting Setmore access token:', error);
      throw error;
    }
  }

  /**
   * Refresh the access token using the refresh token
   */
  private async refreshAccessToken(): Promise<string> {
    try {
      // Use the provided refresh token
      if (!this.refreshToken) {
        throw new Error('Setmore refresh token not available');
      }

      const response = await fetch(`${this.baseUrl}/o/oauth2/token?refreshToken=${this.refreshToken}`);
      const data = await response.json();

      if (!data.response || !data.data?.token?.access_token) {
        throw new Error('Failed to refresh Setmore access token');
      }

      const accessToken = data.data.token.access_token;
      const expiresIn = data.data.token.expires_in || 604799; // Default to 7 days
      const expiresAt = new Date(Date.now() + expiresIn * 1000);
      
      // Save the new access token
      await this.tokenManager.storeTokens(
        this.companyId, 
        OAuthProviderType.SETMORE,
        {
          accessToken,
          expiresAt,
          tokenType: data.data.token.token_type,
          providerId: data.data.token.user_id
        }
      );

      this.accessToken = accessToken;
      return accessToken;
    } catch (error) {
      console.error('Error refreshing Setmore access token:', error);
      throw error;
    }
  }

  /**
   * Generic API request method with automatic token refresh
   */
  private async apiRequest<T>(endpoint: string, method: string = 'GET', body?: any): Promise<T> {
    try {
      let accessToken = await this.getAccessToken();
      
      // Try the request with the current token
      const makeRequest = async (token: string): Promise<T> => {
        const options: RequestInit = {
          method,
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        };

        if (body && (method === 'POST' || method === 'PUT')) {
          options.body = JSON.stringify(body);
        }

        console.log(`[Setmore] ${method} ${endpoint}`);
        const response = await fetch(`${this.baseUrl}${endpoint}`, options);
        
        if (response.status === 401) {
          // Token expired, refresh and try again
          console.log('[Setmore] Token expired, refreshing...');
          const newToken = await this.refreshAccessToken();
          return await makeRequest(newToken);
        }

        const data = await response.json();
        
        if (!data.response) {
          throw new Error(data.msg || 'Request failed');
        }
        
        return data.data;
      };

      return await makeRequest(accessToken);
    } catch (error) {
      console.error(`Error in Setmore API request to ${endpoint}:`, error);
      throw error;
    }
  }

  /**
   * Get all services
   */
  async getServices(): Promise<SetmoreService[]> {
    const data = await this.apiRequest<{ services: SetmoreService[] }>('/bookingapi/services');
    return data.services;
  }

  /**
   * Get all service categories
   */
  async getServiceCategories(): Promise<SetmoreServiceCategory[]> {
    const data = await this.apiRequest<{ service_categories: SetmoreServiceCategory[] }>(
      '/bookingapi/services/categories'
    );
    return data.service_categories;
  }

  /**
   * Get services by category key
   */
  async getServicesByCategory(categoryKey: string): Promise<SetmoreService[]> {
    const data = await this.apiRequest<{ services: SetmoreService[] }>(
      `/bookingapi/services/categories/${categoryKey}`
    );
    return data.services;
  }

  /**
   * Get all staff
   */
  async getStaff(): Promise<SetmoreStaff[]> {
    const data = await this.apiRequest<{ staffs: SetmoreStaff[]; cursor?: string }>('/bookingapi/staffs');
    const staffList = [...data.staffs];

    // Handle pagination with cursor if needed
    if (data.cursor) {
      const moreStaff = await this.getNextStaffBatch(data.cursor);
      staffList.push(...moreStaff);
    }

    return staffList;
  }

  /**
   * Get next batch of staff when there are more than 50
   */
  private async getNextStaffBatch(cursor: string): Promise<SetmoreStaff[]> {
    const data = await this.apiRequest<{ staffs: SetmoreStaff[]; cursor?: string }>(
      `/bookingapi/staffs?cursor=${cursor}`
    );
    const staffList = [...data.staffs];

    // Recursively get more staff if there's another cursor
    if (data.cursor) {
      const moreStaff = await this.getNextStaffBatch(data.cursor);
      staffList.push(...moreStaff);
    }

    return staffList;
  }

  /**
   * Get available time slots
   */
  async getTimeSlots(
    staffKey: string,
    serviceKey: string,
    date: string, // format: DD/MM/YYYY
    options?: {
      offHours?: boolean;
      doubleBooking?: boolean;
      slotLimit?: number;
      timezone?: string;
    }
  ): Promise<string[]> {
    const body = {
      staff_key: staffKey,
      service_key: serviceKey,
      selected_date: date,
      off_hours: options?.offHours || false,
      double_booking: options?.doubleBooking || false,
      slot_limit: options?.slotLimit || 30,
      timezone: options?.timezone
    };

    return await this.apiRequest<string[]>('/bookingapi/slots', 'POST', body);
  }

  /**
   * Create a new customer
   */
  async createCustomer(customer: SetmoreCustomer): Promise<SetmoreCustomer> {
    const data = await this.apiRequest<{ customer: SetmoreCustomer }>(
      '/bookingapi/customer/create',
      'POST',
      customer
    );
    return data.customer;
  }

  /**
   * Find customers by name, email or phone
   */
  async findCustomers(params: { firstname: string; email?: string; phone?: string }): Promise<SetmoreCustomer[]> {
    const queryParams = new URLSearchParams();
    queryParams.append('firstname', params.firstname);
    if (params.email) queryParams.append('email', params.email);
    if (params.phone) queryParams.append('phone', params.phone);

    const data = await this.apiRequest<{ customer: SetmoreCustomer[] }>(
      `/bookingapi/customer?${queryParams.toString()}`
    );
    return data.customer;
  }

  /**
   * Create a new appointment
   */
  async createAppointment(appointment: SetmoreAppointment): Promise<SetmoreAppointment> {
    const data = await this.apiRequest<{ appointment: SetmoreAppointment }>(
      '/bookingapi/appointment/create',
      'POST',
      appointment
    );
    return data.appointment;
  }

  /**
   * Update an appointment label
   */
  async updateAppointmentLabel(appointmentKey: string, label: string): Promise<SetmoreAppointment> {
    const data = await this.apiRequest<{ appointment: SetmoreAppointment }>(
      `/bookingapi/appointments/${appointmentKey}/label?label=${encodeURIComponent(label)}`,
      'PUT'
    );
    return data.appointment;
  }

  /**
   * Get appointments by date range
   */
  async getAppointments(
    startDate: string, // format: DD-MM-YYYY
    endDate: string, // format: DD-MM-YYYY
    options?: {
      staffKey?: string;
      includeCustomerDetails?: boolean;
      cursor?: string;
    }
  ): Promise<{ appointments: SetmoreAppointment[]; cursor?: string }> {
    let endpoint = `/bookingapi/appointments?startDate=${startDate}&endDate=${endDate}`;
    
    if (options?.includeCustomerDetails) {
      endpoint += '&customerDetails=true';
    }
    
    if (options?.staffKey) {
      endpoint += `&staff_key=${options.staffKey}`;
    }
    
    if (options?.cursor) {
      endpoint += `&cursor=${options.cursor}`;
    }

    return await this.apiRequest<{ appointments: SetmoreAppointment[]; cursor?: string }>(endpoint);
  }
}

// Export a singleton instance
export default SetmoreClient; 