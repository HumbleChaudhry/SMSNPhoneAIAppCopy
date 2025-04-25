# ClientComm Icon and Splash Screen Instructions

## App Icon Requirements

The app icon should be updated to match the ClientComm branding, using the following specifications:

1. **Icon Base**: Use the MessageSquareText icon from Lucide as the primary element
2. **Color Scheme**: Use the ClientComm brand color #8F0B0B (dark red)
3. **Background**: White or transparent background for better contrast
4. **Format**: Create in PNG format with transparency
5. **Size**: Follow Expo requirements for icons (1024x1024px recommended for the source file)

## Splash Screen Requirements

The splash screen should display the ClientComm logo during app initialization:

1. **Logo**: MessageSquareText icon with "ClientComm" text beside it
2. **Text Style**: "Client" in black, "Comm" in #8F0B0B (dark red)
3. **Background Color**: #8F0B0B (dark red) for the entire splash background
4. **Layout**: Centered logo with text, similar to how it appears on the login screen
5. **Format**: PNG format with transparency for the logo elements
6. **Size**: 1242x2436px (cover all modern device sizes)

## File Locations

Update the following files:

1. **App Icon**: `assets/icon.png` 
2. **Splash Screen**: `assets/splash.png`
3. **Adaptive Icon (Android)**: `assets/adaptive-icon.png`

## Configuration Files

These files are already correctly configured in app.config.js:

```javascript
export default {
  name: "ClientComm",
  slug: "clientcomm",
  version: "1.0.0",
  orientation: "portrait",
  // Uses MessageSquareText icon from assets/icon.png
  icon: "./assets/icon.png",
  userInterfaceStyle: "light",
  splash: {
    // Uses MessageSquareText icon with ClientComm text from assets/splash.png
    image: "./assets/splash.png",
    resizeMode: "contain",
    backgroundColor: "#8F0B0B"
  },
  // ...rest of config
}
```

## Design Guidelines

1. Maintain consistent branding with the ClientComm logo already used in the app
2. The logo design should look like the one implemented in the app loading screen:
   ```jsx
   <View style={styles.logoContainer}>
     <MessageSquareText color="#8F0B0B" size={60} />
     <Text style={styles.logoText}>
       Client<Text style={styles.commText}>Comm</Text>
     </Text>
   </View>
   ```
3. Ensure the logo has proper padding in the splash screen and icon files
4. For Android adaptive icons, make sure the foreground element has transparency
5. Test the splash screen on multiple device sizes to verify it looks good 