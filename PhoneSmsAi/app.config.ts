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
      projectId: "32d8caf4-5c39-46c3-8df6-b33ea9682ffd"
    }
  }
}; 