export default {
  name: "ClientComm",
  slug: "clientcomm",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "light",
  splash: {
    image: "./assets/splash.png",
    resizeMode: "contain",
    backgroundColor: "#8F0B0B"
  },
  assetBundlePatterns: [
    "**/*"
  ],
  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.clientcomm.app"
  },
  android: {
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#8F0B0B"
    },
    package: "com.clientcomm.app"
  },
  web: {
    favicon: "./assets/favicon.png"
  },
  plugins: [
    "expo-router"
  ],
  scheme: "clientcomm",
  extra: {
    eas: {
      projectId: "your-project-id"
    },
    // Add OAuth client IDs for different providers
    oauthProviders: {
      // Google Calendar OAuth credentials
      googleCalendar: {
        clientId: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || "",
        clientSecret: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_SECRET || "",
        redirectUri: process.env.EXPO_PUBLIC_GOOGLE_REDIRECT_URI || "exp://localhost:8081/--/oauth/google"
      },
      // Microsoft Outlook OAuth credentials
      outlook: {
        clientId: process.env.EXPO_PUBLIC_OUTLOOK_CLIENT_ID || "",
        clientSecret: process.env.EXPO_PUBLIC_OUTLOOK_CLIENT_SECRET || "",
        redirectUri: process.env.EXPO_PUBLIC_OUTLOOK_REDIRECT_URI || "exp://localhost:8081/--/oauth/outlook"
      },
      // Calendly OAuth credentials
      calendly: {
        clientId: process.env.EXPO_PUBLIC_CALENDLY_CLIENT_ID || "",
        clientSecret: process.env.EXPO_PUBLIC_CALENDLY_CLIENT_SECRET || "",
        redirectUri: process.env.EXPO_PUBLIC_CALENDLY_REDIRECT_URI || "exp://localhost:8081/--/oauth/calendly"
      },
      // Setmore OAuth credentials
      setmore: {
        clientId: process.env.EXPO_PUBLIC_SETMORE_CLIENT_ID || "",
        clientSecret: process.env.EXPO_PUBLIC_SETMORE_CLIENT_SECRET || "",
        redirectUri: process.env.EXPO_PUBLIC_SETMORE_REDIRECT_URI || "exp://localhost:8081/--/oauth/setmore"
      },
      // Squire OAuth credentials
      squire: {
        clientId: process.env.EXPO_PUBLIC_SQUIRE_CLIENT_ID || "",
        clientSecret: process.env.EXPO_PUBLIC_SQUIRE_CLIENT_SECRET || "",
        redirectUri: process.env.EXPO_PUBLIC_SQUIRE_REDIRECT_URI || "exp://localhost:8081/--/oauth/squire"
      },
      // Square OAuth credentials
      square: {
        clientId: process.env.EXPO_PUBLIC_SQUARE_CLIENT_ID || "",
        clientSecret: process.env.EXPO_PUBLIC_SQUARE_CLIENT_SECRET || "",
        redirectUri: process.env.EXPO_PUBLIC_SQUARE_REDIRECT_URI || "exp://localhost:8081/--/oauth/square"
      }
    }
  }
}; 