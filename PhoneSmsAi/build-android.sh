#!/bin/bash
set -e

# Check for custom icons and update them if present
if [ -f "./update_icons.sh" ]; then
  echo "Checking for custom icons..."
  ./update_icons.sh
fi

# Set environment variable to avoid Expo config loading
export NODE_ENV=production

# Navigate to the Android directory
cd android

# Clean build
./gradlew clean

# Build release APK
./gradlew assembleRelease

echo "Build completed. APK can be found at:"
echo "android/app/build/outputs/apk/release/app-release.apk" 