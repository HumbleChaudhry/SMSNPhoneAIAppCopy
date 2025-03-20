import { LinkingOptions } from '@react-navigation/native';

export const linking: LinkingOptions<any> = {
  prefixes: ['smsai://', 'https://smsai.app'],
  config: {
    screens: {
      '(auth)': {
        screens: {
          'index': '',
          'login': 'login',
          'register': 'register',
          'company': {
            screens: {
              'select': 'select',
              'register': 'register'
            }
          }
        },
      },
      '(app)': {
        screens: {
          'dashboard': 'dashboard',
          'clients': 'clients',
          'messages/compose': 'compose',
          'messages/index': 'messages',
          'generators/index': 'generators',
          'settings': 'settings',
        },
      },
    },
  },
}; 