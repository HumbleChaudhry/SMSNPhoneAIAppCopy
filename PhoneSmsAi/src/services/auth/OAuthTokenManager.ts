import { supabase } from '../../../lib/supabase';

export enum OAuthProviderType {
  GOOGLE_CALENDAR = 'google_calendar',
  SETMORE = 'setmore',
  SQUIRE = 'squire',
  // These will be implemented later
  OUTLOOK = 'outlook',
  CALENDLY = 'calendly',
  SQUARE = 'square'
}

export interface OAuthTokenData {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  tokenType?: string;
  scope?: string;
  providerId?: string; // Provider-specific ID (like Google user ID)
}

export interface StoredOAuthToken {
  id: string;
  company_id: string;
  provider: OAuthProviderType;
  access_token: string;
  refresh_token?: string;
  expires_at?: string; // ISO string
  token_type?: string;
  scope?: string;
  provider_id?: string;
  created_at: string;
  updated_at: string;
}

/**
 * Manages OAuth tokens for different scheduling providers
 */
export class OAuthTokenManager {

  /**
   * Stores OAuth tokens in the database
   */
  async storeTokens(
    companyId: string, 
    providerType: OAuthProviderType, 
    tokenData: OAuthTokenData
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('oauth_tokens')
        .upsert(
          {
            company_id: companyId,
            provider: providerType,
            access_token: tokenData.accessToken,
            refresh_token: tokenData.refreshToken,
            expires_at: tokenData.expiresAt?.toISOString(),
            token_type: tokenData.tokenType,
            scope: tokenData.scope,
            provider_id: tokenData.providerId,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'company_id,provider' }
        );

      if (error) {
        console.error('Error storing OAuth tokens:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in storeTokens:', error);
      return false;
    }
  }
  
  /**
   * Retrieves the stored tokens for a company and provider
   */
  async getTokens(companyId: string, providerType: OAuthProviderType): Promise<OAuthTokenData | null> {
    try {
      const { data, error } = await supabase
        .from('oauth_tokens')
        .select('*')
        .eq('company_id', companyId)
        .eq('provider', providerType)
        .single();
        
      if (error || !data) {
        return null;
      }
      
      return {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt: data.expires_at ? new Date(data.expires_at) : undefined,
        tokenType: data.token_type,
        scope: data.scope,
        providerId: data.provider_id
      };
    } catch (error) {
      console.error('Error in getTokens:', error);
      return null;
    }
  }
  
  /**
   * Checks if the token is expired and needs refreshing
   */
  isTokenExpired(tokenData: OAuthTokenData): boolean {
    if (!tokenData.expiresAt) {
      return false; // If no expiration is set, assume it doesn't expire
    }
    
    // Consider token expired 5 minutes before actual expiry
    const expiryBuffer = 5 * 60 * 1000; // 5 minutes in milliseconds
    const now = new Date();
    return now.getTime() > tokenData.expiresAt.getTime() - expiryBuffer;
  }
  
  /**
   * Deletes tokens for a company and provider
   */
  async deleteTokens(companyId: string, providerType: OAuthProviderType): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('oauth_tokens')
        .delete()
        .eq('company_id', companyId)
        .eq('provider', providerType);
        
      if (error) {
        console.error('Error deleting OAuth tokens:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in deleteTokens:', error);
      return false;
    }
  }
}

export default new OAuthTokenManager(); 