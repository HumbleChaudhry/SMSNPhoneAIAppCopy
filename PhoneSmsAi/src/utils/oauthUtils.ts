import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { makeRedirectUri } from 'expo-auth-session';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from '../../lib/supabase';
import OAuthTokenManager, { OAuthProviderType, OAuthTokenData } from '../services/auth/OAuthTokenManager';
import SchedulingService from '../services/scheduling/SchedulingService';

// Make sure your app.config.js or app.json contains these config values
const oauthProviders = Constants.expoConfig?.extra?.oauthProviders || {};
const appScheme = Constants.expoConfig?.scheme || 'clientcomm';

// Define provider configs
interface OAuthConfig {
  authorizationEndpoint: string;
  tokenEndpoint: string;
  revocationEndpoint?: string;
  scopes: string[];
  redirectPath?: string;
}

const providerConfigs: Record<OAuthProviderType, OAuthConfig> = {
  [OAuthProviderType.GOOGLE_CALENDAR]: {
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
    revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
    scopes: [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/calendar.events',
      'profile',
      'email'
    ],
    redirectPath: '/oauth/google'
  },
  [OAuthProviderType.SETMORE]: {
    authorizationEndpoint: 'https://developer.setmore.com/api/v1/o/oauth2/authorize',
    tokenEndpoint: 'https://developer.setmore.com/api/v1/o/oauth2/token',
    scopes: ['profile', 'appointments'],
    redirectPath: '/oauth/setmore'
  },
  [OAuthProviderType.SQUIRE]: {
    authorizationEndpoint: 'https://api.getsquire.com/oauth/authorize',
    tokenEndpoint: 'https://api.getsquire.com/oauth/token',
    scopes: ['read_appointments', 'write_appointments'],
    redirectPath: '/oauth/squire'
  },
  // These will be implemented later
  [OAuthProviderType.OUTLOOK]: {
    authorizationEndpoint: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    tokenEndpoint: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    scopes: [
      'offline_access',
      'User.Read',
      'Calendars.ReadWrite'
    ],
    redirectPath: '/oauth/outlook'
  },
  [OAuthProviderType.CALENDLY]: {
    authorizationEndpoint: 'https://auth.calendly.com/oauth/authorize',
    tokenEndpoint: 'https://auth.calendly.com/oauth/token',
    scopes: [],
    redirectPath: '/oauth/calendly'
  },
  [OAuthProviderType.SQUARE]: {
    authorizationEndpoint: 'https://connect.squareup.com/oauth2/authorize',
    tokenEndpoint: 'https://connect.squareup.com/oauth2/token',
    scopes: ['APPOINTMENTS_READ', 'APPOINTMENTS_WRITE'],
    redirectPath: '/oauth/square'
  }
};

// Initialize OAuth
WebBrowser.maybeCompleteAuthSession();

/**
 * Generic function to initiate OAuth flow for any provider
 */
export async function initiateOAuth(
  provider: OAuthProviderType,
  companyId: string,
  useDirectMode = false
): Promise<{ success: boolean; error?: string }> {
  try {
    // Get provider configuration
    const providerConfig = providerConfigs[provider];
    const clientId = getClientId(provider);
    
    // Add logging to show which client ID is being used
    if (provider === OAuthProviderType.GOOGLE_CALENDAR) {
      if (Platform.OS === 'android' && __DEV__) {
        console.log(`Using web client ID for Android development: ${clientId.substring(0, 10)}...`);
      } else {
        console.log(`Using ${Platform.OS} client ID: ${clientId.substring(0, 10)}...`);
      }
    }
    
    // Use platform-specific redirect URIs for Google
    let redirectUri: string;
    
    if (provider === OAuthProviderType.GOOGLE_CALENDAR) {
      if (Platform.OS === 'ios') {
        // iOS uses a special URL scheme format provided by Google
        redirectUri = AuthSession.makeRedirectUri({
          scheme: 'com.googleusercontent.apps.310969396969-of91k3rsjk9bc3s7e1o81u2i8oui83jq'
        });
        console.log('Using iOS-specific redirect URI with Google URL scheme');
      } else if (Platform.OS === 'android') {
        // For Android, we have to be more explicit with redirect URIs
        
        // When using direct mode, use the actual Android package-based URI
        if (useDirectMode) {
          redirectUri = 'com.clientcomm.app:/oauth2redirect/google';
          console.log('Using direct package URI for Android: ' + redirectUri);
        } else {
          // For proxy mode, this is more reliable with Google
          redirectUri = 'https://oauth2.googleapis.com/oauth2redirect';
          console.log('Using Google preferred redirect: ' + redirectUri);
        }
      } else {
        // Fallback for web or other platforms
        redirectUri = AuthSession.makeRedirectUri();
      }
    } else {
      // For other providers, use the normal approach
      redirectUri = AuthSession.makeRedirectUri({
        scheme: typeof appScheme === 'string' ? appScheme : 'clientcomm',
        path: providerConfig.redirectPath
      });
    }
    
    console.log(`Initiating OAuth for ${provider} (${Platform.OS})`);
    console.log(`Using redirect URI: ${redirectUri}`);
    
    if (!clientId) {
      console.error(`Missing OAuth client ID for ${provider} on ${Platform.OS}`);
      return { 
        success: false, 
        error: `OAuth client ID missing for ${Platform.OS}` 
      };
    }

    if (!redirectUri) {
      console.error(`Failed to generate redirect URI for ${provider}`);
      return {
        success: false,
        error: 'Could not generate OAuth redirect URI'
      };
    }

    // Create AuthSession configuration
    const discovery = {
      authorizationEndpoint: providerConfig.authorizationEndpoint,
      tokenEndpoint: providerConfig.tokenEndpoint,
      revocationEndpoint: providerConfig.revocationEndpoint
    };

    // Set up custom configuration based on provider and platform
    let extraParams: Record<string, string> = {
      access_type: 'offline',
      prompt: 'consent'
    };
    
    // Additional platform/provider specific params
    if (provider === OAuthProviderType.GOOGLE_CALENDAR) {
      if (Platform.OS === 'ios') {
        // iOS-specific config for Google
        extraParams.prompt = 'consent select_account';
      } else if (Platform.OS === 'android') {
        // Android-specific config for Google
      }
    }

    console.log(`Starting OAuth flow with scopes: ${
      Array.isArray(providerConfig.scopes) 
        ? providerConfig.scopes.join(', ') 
        : String(providerConfig.scopes)
    }`);

    // Setup the auth request with correct configuration
    const authRequest = new AuthSession.AuthRequest({
      clientId,
      scopes: providerConfig.scopes,
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      usePKCE: true,
      extraParams
    });

    // Use appropriate options for promptAsync based on provider
    const promptOptions: AuthSession.AuthRequestPromptOptions = {
      showInRecents: true
    };
    
    // For Android in development with Google, handle proxy vs direct mode
    if (provider === OAuthProviderType.GOOGLE_CALENDAR && Platform.OS === 'android' && __DEV__) {
      if (useDirectMode) {
        console.log('Using direct mode without proxy for Google OAuth on Android');
      } else {
        console.log('Forcing proxy usage for Google OAuth on Android');
        // @ts-ignore - TypeScript doesn't recognize the useProxy option
        promptOptions.useProxy = true;
      }
    }
    
    // Start the authentication flow with proper configuration
    const result = await authRequest.promptAsync(discovery, promptOptions);
    
    console.log('Auth result type:', result.type);

    if (result.type === 'success' && result.params.code) {
      console.log('Successfully received authorization code');
      // Exchange code for tokens
      const tokenResult = await exchangeCodeForToken(
        provider,
        result.params.code,
        authRequest.codeVerifier || '',
        redirectUri
      );

      if (tokenResult.success && tokenResult.tokens) {
        console.log('Successfully exchanged code for tokens');
        // Store tokens in the database
        const tokenManager = OAuthTokenManager;
        await tokenManager.storeTokens(companyId, provider, tokenResult.tokens);

        // Update provider status in scheduling_providers table
        const schedulingService = new SchedulingService(companyId);
        await schedulingService.connectProvider(provider, tokenResult.tokens);

        return { success: true };
      } else {
        console.error('Token exchange error:', tokenResult.error);
        return {
          success: false,
          error: tokenResult.error || 'Failed to exchange code for token'
        };
      }
    } else if (result.type === 'error') {
      console.error('Auth error:', result.error);
      return {
        success: false,
        error: result.error?.message || 'Authentication failed'
      };
    } else {
      console.log('Auth canceled or failed with type:', result.type);
      return {
        success: false,
        error: 'Authentication was canceled or failed'
      };
    }
  } catch (error) {
    console.error('OAuth error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unknown error occurred'
    };
  }
}

/**
 * Exchange authorization code for tokens
 */
async function exchangeCodeForToken(
  provider: OAuthProviderType,
  code: string,
  codeVerifier: string,
  redirectUri: string
): Promise<{ success: boolean; tokens?: OAuthTokenData; error?: string }> {
  try {
    const tokenEndpoint = providerConfigs[provider].tokenEndpoint;
    const clientId = getClientId(provider);
    const clientSecret = getClientSecret(provider);

    // Prepare the token request body
    const tokenRequestBody = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: clientId,
      redirect_uri: redirectUri,
      code_verifier: codeVerifier
    });

    // Only add client_secret if it exists and is not empty
    if (clientSecret) {
      tokenRequestBody.append('client_secret', clientSecret);
      console.log('Using client secret for token exchange');
    }

    // Log request details for debugging (redact sensitive info)
    console.log(`Exchanging code for token at ${tokenEndpoint}`);
    console.log(`Using client ID: ${clientId ? clientId.substring(0, 10) + '...' : 'null'}`);
    console.log(`Using redirect URI: ${redirectUri}`);

    // Special handling for Android in development mode with web client
    if (provider === OAuthProviderType.GOOGLE_CALENDAR && Platform.OS === 'android' && __DEV__) {
      console.log('Using web client token exchange flow for Android development');
    }

    // Make the token request
    const tokenResponse = await fetch(tokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: tokenRequestBody.toString()
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json();
      console.error('Token exchange failed:', errorData);
      return { 
        success: false, 
        error: `Token exchange failed: ${JSON.stringify(errorData)}` 
      };
    }

    const tokenData = await tokenResponse.json();
    console.log('Token exchange successful');

    // Calculate token expiration time
    const expiresInSeconds = tokenData.expires_in || 3600;
    const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);

    return {
      success: true,
      tokens: {
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token,
        expiresAt,
        tokenType: tokenData.token_type,
        scope: tokenData.scope,
        providerId: tokenData.id_token ? extractSubjectFromJWT(tokenData.id_token) : undefined
      }
    };
  } catch (error) {
    console.error('Token exchange error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to exchange code for token'
    };
  }
}

/**
 * Get the client ID for a provider
 */
function getClientId(provider: OAuthProviderType): string {
  switch (provider) {
    case OAuthProviderType.GOOGLE_CALENDAR:
      // Use platform-specific client IDs for Google Calendar
      if (Platform.OS === 'ios') {
        return process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID_IOS || '';
      } else if (Platform.OS === 'android') {
        // For Android direct mode, always use the Android client ID
        // For proxy mode in development, use the web client ID
        return process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID_ANDROID || '';
      } else {
        return ''; // Web or other platforms
      }
    case OAuthProviderType.SETMORE:
      return oauthProviders.setmore?.clientId || '';
    case OAuthProviderType.SQUIRE:
      return oauthProviders.squire?.clientId || '';
    case OAuthProviderType.OUTLOOK:
      return oauthProviders.outlook?.clientId || '';
    case OAuthProviderType.CALENDLY:
      return oauthProviders.calendly?.clientId || '';
    case OAuthProviderType.SQUARE:
      return oauthProviders.square?.clientId || '';
    default:
      return '';
  }
}

/**
 * Get the client secret for a provider
 */
function getClientSecret(provider: OAuthProviderType): string {
  switch (provider) {
    case OAuthProviderType.GOOGLE_CALENDAR:
      // Use client secret with web client ID for Android in development
      if (Platform.OS === 'android' && __DEV__) {
        return process.env.EXPO_PUBLIC_GOOGLE_CLIENT_SECRET || '';
      }
      // Otherwise no client secret for mobile
      return '';
    case OAuthProviderType.SETMORE:
      return oauthProviders.setmore?.clientSecret || '';
    case OAuthProviderType.SQUIRE:
      return oauthProviders.squire?.clientSecret || '';
    case OAuthProviderType.OUTLOOK:
      return oauthProviders.outlook?.clientSecret || '';
    case OAuthProviderType.CALENDLY:
      return oauthProviders.calendly?.clientSecret || '';
    case OAuthProviderType.SQUARE:
      return oauthProviders.square?.clientSecret || '';
    default:
      return '';
  }
}

/**
 * Extract the subject from a JWT token
 */
function extractSubjectFromJWT(token: string): string | undefined {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(jsonPayload);
    return payload.sub;
  } catch (error) {
    console.error('Error extracting subject from JWT:', error);
    return undefined;
  }
}

/**
 * Custom polyfill for atob which works in React Native
 */
function atob(data: string): string {
  if (Platform.OS === 'web') {
    return window.atob(data);
  } else {
    // For React Native
    const keyStr = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
    let output = '';
    let chr1, chr2, chr3;
    let enc1, enc2, enc3, enc4;
    let i = 0;
    
    // Remove all characters that are not A-Z, a-z, 0-9, +, /, or =
    const base64 = String(data).replace(/[^A-Za-z0-9\+\/\=]/g, '');
    
    do {
      enc1 = keyStr.indexOf(base64.charAt(i++));
      enc2 = keyStr.indexOf(base64.charAt(i++));
      enc3 = keyStr.indexOf(base64.charAt(i++));
      enc4 = keyStr.indexOf(base64.charAt(i++));
      
      chr1 = (enc1 << 2) | (enc2 >> 4);
      chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
      chr3 = ((enc3 & 3) << 6) | enc4;
      
      output = output + String.fromCharCode(chr1);
      
      if (enc3 !== 64) {
        output = output + String.fromCharCode(chr2);
      }
      if (enc4 !== 64) {
        output = output + String.fromCharCode(chr3);
      }
    } while (i < base64.length);
    
    return output;
  }
} 