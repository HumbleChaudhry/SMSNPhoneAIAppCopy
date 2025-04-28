#!/bin/bash
set -e

# Script to build the Android app and install it directly on a connected device

echo "Building and installing app on connected device..."

# Check for custom icons and update them if present
if [ -f "./update_icons.sh" ]; then
  echo "Checking for custom icons..."
  ./update_icons.sh
fi

# Set environment variable to avoid Expo config loading
export NODE_ENV=production

# Check if any devices are connected
DEVICES=$(adb devices | grep -v "List" | grep -v "^$" | wc -l)

if [ "$DEVICES" -eq 0 ]; then
  echo "❌ No devices found. Please connect your device and enable USB debugging."
  exit 1
fi

# If multiple devices are connected, let the user select one
if [ "$DEVICES" -gt 1 ]; then
  echo "Multiple devices detected. Please select a device:"
  adb devices | grep -v "List" | grep -v "^$" | nl -w2 -s') '
  
  read -p "Enter the number of the device to install on: " DEVICE_NUM
  
  # Get the selected device serial number
  DEVICE_SERIAL=$(adb devices | grep -v "List" | grep -v "^$" | sed -n "${DEVICE_NUM}p" | awk '{print $1}')
  
  if [ -z "$DEVICE_SERIAL" ]; then
    echo "❌ Invalid selection. Please try again."
    exit 1
  fi
  
  echo "Selected device: $DEVICE_SERIAL"
  INSTALL_COMMAND="adb -s $DEVICE_SERIAL install -r"
else
  # Only one device, use it
  DEVICE_SERIAL=$(adb devices | grep -v "List" | grep -v "^$" | awk '{print $1}')
  echo "Using device: $DEVICE_SERIAL"
  INSTALL_COMMAND="adb install -r"
fi

echo "✅ Device found. Building app..."

# Navigate to the Android directory
cd android

# Clean build
./gradlew clean

# Build release APK
./gradlew assembleRelease

# Check if build was successful
if [ ! -f "app/build/outputs/apk/release/app-release.apk" ]; then
  echo "❌ Build failed. APK not found."
  exit 1
fi

echo "✅ Build completed successfully."
echo "📱 Installing APK on device..."

# Install the APK on the connected device
$INSTALL_COMMAND app/build/outputs/apk/release/app-release.apk

# Check if installation was successful
if [ $? -eq 0 ]; then
  echo "✅ Installation completed successfully."
  echo "🚀 App installed on your device!"
else
  echo "❌ Installation failed. Please check the error messages."
  exit 1
fi 