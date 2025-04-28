import { ExpoConfig } from 'expo/config';
import appJson from './app.json';

// Get the expo config from app.json
const expoConfig = appJson.expo as ExpoConfig;

// Override or extend the config as needed
const config: ExpoConfig = {
  ...expoConfig,
  // Add any additional configurations or overrides here
};

export default config; 