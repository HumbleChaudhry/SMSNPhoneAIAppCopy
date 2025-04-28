#!/bin/bash
set -e

# Script to replace default app icons with custom ones for Android build

echo "Updating app icons for Android build..."

# Check if custom icons exist
if [ -f "custom_icon.png" ]; then
  echo "Found custom_icon.png, replacing assets/icon.png..."
  cp custom_icon.png assets/icon.png
  echo "✅ Icon updated"
else
  echo "❌ custom_icon.png not found. Please place your custom icon file in the project root."
fi

if [ -f "custom_favicon.png" ]; then
  echo "Found custom_favicon.png, replacing assets/favicon.png..."
  cp custom_favicon.png assets/favicon.png
  echo "✅ Favicon updated"
else
  echo "❌ custom_favicon.png not found. Please place your custom favicon file in the project root."
fi

# Update adaptive icon if available
if [ -f "custom_adaptive_icon.png" ]; then
  echo "Found custom_adaptive_icon.png, replacing assets/adaptive-icon.png..."
  cp custom_adaptive_icon.png assets/adaptive-icon.png
  echo "✅ Adaptive icon updated"
else
  echo "Note: No custom adaptive icon found. Using default adaptive icon."
fi

echo ""
echo "Icon update complete. You can now build your Android app with:"
echo "./build-android.sh" 