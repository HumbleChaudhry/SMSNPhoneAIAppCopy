module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/PhoneSmsAi/jest.setup.js'],
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg)',
  ],
  modulePathIgnorePatterns: [
    '<rootDir>/.cursor/',
    '<rootDir>/.vscode/',
    '<rootDir>/AppData/',
    'node_modules',
  ],
  roots: ['<rootDir>'],
};
