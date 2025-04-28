# Custom App Icon Instructions

This guide explains how to use your custom icons for the Android app build.

## Quick Start

1. Rename your custom icon files to:
   - `custom_icon.png` (main app icon)
   - `custom_favicon.png` (favicon for web)
   - `custom_adaptive_icon.png` (Android adaptive icon - optional)

2. Place these files in the project root directory

3. Run the build script which will automatically use your custom icons:
   ```
   ./build-android.sh
   ```

## Icon Requirements

For best results, your custom icons should follow these specifications:

- **custom_icon.png**: 1024×1024 pixels, PNG format with transparency
- **custom_favicon.png**: 64×64 pixels, PNG format with transparency
- **custom_adaptive_icon.png**: 432×432 pixels, PNG format with transparency

If your files don't match these dimensions, they will still work but may appear distorted.

## Manual Update

If you prefer to update the icons manually:

1. Replace these files directly:
   - `assets/icon.png`
   - `assets/favicon.png`
   - `assets/adaptive-icon.png`

2. Then run the build script:
   ```
   ./build-android.sh
   ```

## Troubleshooting

If your custom icons aren't showing up:

1. Check that your files are correctly named `custom_icon.png`, `custom_favicon.png`, and/or `custom_adaptive_icon.png`
2. Make sure they're placed in the project root directory
3. Verify the files are in PNG format
4. Try running the update script manually: `./update_icons.sh` 