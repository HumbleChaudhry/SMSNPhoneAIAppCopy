# ClientComm Assets

This directory contains the assets for the ClientComm app.

1. **icon.png** - The app icon (1024x1024px)
2. **splash.png** - The splash screen (1242x2436px)
3. **adaptive-icon.png** - Android adaptive icon (432x432px)
4. **favicon.png** - Web favicon (64x64px)

## Asset Generation

To generate the required assets:

1. Run the app: `npx expo start`
2. Open the app and navigate to `/assets-generator` route
3. Click "Generate All Assets" 
4. Move the generated files to this directory

## Design Guidelines

- **Icon**: Use the MessageSquareText icon from Lucide with #8F0B0B color
- **Splash Screen**: MessageSquareText icon with "ClientComm" text (Client in black, Comm in #8F0B0B)
- **Background**: White background for icons, #8F0B0B for splash
- **Layout**: Maintain consistent branding with the ClientComm logo used in the app

See ICON_AND_SPLASH_INSTRUCTIONS.md in the project root for detailed requirements. 