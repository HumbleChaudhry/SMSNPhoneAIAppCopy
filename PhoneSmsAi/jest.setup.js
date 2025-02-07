import '@testing-library/jest-native/extend-expect';
import { jest } from '@jest/globals';

// Mock React Native
jest.mock('react-native', () => ({
  Platform: {
    OS: 'ios',
    select: jest.fn((obj) => obj.ios),
  },
}));

// Mock Expo Secure Store
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

// Mock React Native URL Polyfill
jest.mock('react-native-url-polyfill/auto', () => ({}));

// Mock Expo Router
jest.mock('expo-router', () => ({
  router: {
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
  },
  usePathname: jest.fn(),
  useLocalSearchParams: jest.fn(),
}));

// Mock React Native Paper
jest.mock('react-native-paper', () => ({
  Button: 'Button',
  Text: 'Text',
  TextInput: 'TextInput',
  Portal: 'Portal',
  Modal: 'Modal',
  List: {
    Item: 'List.Item',
    Icon: 'List.Icon',
    Section: 'List.Section',
  },
  Card: {
    Title: 'Card.Title',
    Content: 'Card.Content',
  },
  Chip: 'Chip',
  FAB: 'FAB',
  IconButton: 'IconButton',
  Switch: 'Switch',
  useTheme: jest.fn(() => ({
    colors: {
      primary: '#000000',
    },
  })),
}));

// Mock the AuthContext
jest.mock('./contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'test-user-id' },
    session: { access_token: 'test-token' },
    loading: false,
  }),
  AuthProvider: ({ children }) => children,
}));

// Mock the CompanyContext
jest.mock('./contexts/CompanyContext', () => ({
  useCompany: () => ({
    company: { id: 'test-company-id', name: 'Test Company' },
    loading: false,
    error: null,
  }),
  CompanyProvider: ({ children }) => children,
}));

// Mock Supabase
jest.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: jest.fn(),
    auth: {
      getSession: jest.fn(),
      onAuthStateChange: jest.fn(),
    },
  }),
}));
