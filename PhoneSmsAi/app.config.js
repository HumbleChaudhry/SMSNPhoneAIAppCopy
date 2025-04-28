export default {
  name: 'ClientComm',
  slug: 'clientcomm',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'cover',
    backgroundColor: '#8F0B0B',
  },
  updates: {
    url: "https://u.expo.dev/32d8caf4-5c39-46c3-8df6-b33ea9682ffd"
  },
  assetBundlePatterns: ['**/*'],
  experiments: {
    newArchEnabled: false,
    tsconfigPaths: true,
  },
  ios: {
    runtimeVersion: {
      policy: "appVersion"
    },
    supportsTablet: true,
    bundleIdentifier: 'com.clientcomm.app',
    buildNumber: '1',
    usesNonExemptEncryption: false,
    infoPlist: {
      CFBundleURLTypes: [
        {
          CFBundleURLSchemes: [
            'clientcomm',
            'com.googleusercontent.apps.310969396969-of91k3rsjk9bc3s7e1o81u2i8oui83jq',
          ],
        },
      ],
    },
  },
  android: {
    runtimeVersion: "1.0.0",
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#8F0B0B',
      foregroundImageScale: 0.8,
    },
    package: 'com.clientcomm.app',
    googleServicesFile: './google-services.json',
    enableDangerousExperimentalLeanBuilds: true,
    intentFilters: [
      {
        action: 'VIEW',
        data: [
          {
            scheme: 'clientcomm',
            host: '*',
          },
          {
            scheme: 'com.clientcomm.app',
            host: 'oauth2redirect',
            pathPrefix: '/google',
          },
        ],
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ],
    permissions: ['INTERNET'],
  },
  web: {
    favicon: './assets/favicon.png',
    bundler: 'metro',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#8F0B0B',
        imageResizeMode: 'cover',
        image: './assets/splash.png',
      },
    ],
  ],
  scheme: 'clientcomm',
  extra: {
    eas: {
      projectId: '32d8caf4-5c39-46c3-8df6-b33ea9682ffd',
    },
    // Add OAuth client IDs for different providers
    oauthProviders: {
      // Google Calendar OAuth credentials
      googleCalendar: {
        // We use process.env variables directly but add fallbacks here for safety
        clientId:
          process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID_WEB ||
          '310969396969-heekp37vnuptq5vc8hh1ame04gaol16a.apps.googleusercontent.com',
        clientSecret:
          process.env.EXPO_PUBLIC_GOOGLE_CLIENT_SECRET ||
          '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',
        redirectUri: 'https://auth.expo.io/@anonymous/clientcomm',
      },
      // Setmore OAuth credentials
      setmore: {
        clientId: process.env.EXPO_PUBLIC_SETMORE_CLIENT_ID || '',
        clientSecret: process.env.EXPO_PUBLIC_SETMORE_CLIENT_SECRET || '',
        redirectUri:
          process.env.EXPO_PUBLIC_SETMORE_REDIRECT_URI ||
          'exp://localhost:8081/--/oauth/setmore',
      },
      // Squire OAuth credentials
      squire: {
        clientId: process.env.EXPO_PUBLIC_SQUIRE_CLIENT_ID || '',
        clientSecret: process.env.EXPO_PUBLIC_SQUIRE_CLIENT_SECRET || '',
        redirectUri:
          process.env.EXPO_PUBLIC_SQUIRE_REDIRECT_URI ||
          'exp://localhost:8081/--/oauth/squire',
      },
      // Other providers (to be implemented later)
      outlook: {
        clientId: process.env.EXPO_PUBLIC_OUTLOOK_CLIENT_ID || '',
        clientSecret: process.env.EXPO_PUBLIC_OUTLOOK_CLIENT_SECRET || '',
        redirectUri:
          process.env.EXPO_PUBLIC_OUTLOOK_REDIRECT_URI ||
          'exp://localhost:8081/--/oauth/outlook',
      },
      calendly: {
        clientId: process.env.EXPO_PUBLIC_CALENDLY_CLIENT_ID || '',
        clientSecret: process.env.EXPO_PUBLIC_CALENDLY_CLIENT_SECRET || '',
        redirectUri:
          process.env.EXPO_PUBLIC_CALENDLY_REDIRECT_URI ||
          'exp://localhost:8081/--/oauth/calendly',
      },
      square: {
        clientId: process.env.EXPO_PUBLIC_SQUARE_CLIENT_ID || '',
        clientSecret: process.env.EXPO_PUBLIC_SQUARE_CLIENT_SECRET || '',
        redirectUri:
          process.env.EXPO_PUBLIC_SQUARE_REDIRECT_URI ||
          'exp://localhost:8081/--/oauth/square',
      },
    },
  },
};
