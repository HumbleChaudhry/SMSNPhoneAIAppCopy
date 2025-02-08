import { LinkingOptions } from '@react-navigation/native';

export const linking: LinkingOptions<any> = {
  prefixes: ['smsai://', 'https://smsai.app'],
  config: {
    screens: {
      '(auth)': {
        screens: {
          'sign-in': 'sign-in',
          'sign-up': 'sign-up',
          'company-select': 'companies',
        },
      },
      '(app)': {
        screens: {
          dashboard: 'dashboard',
          clients: 'clients',
          'messages/compose': 'compose',
          'messages/index': 'messages',
          'generators/index': 'generators',
          settings: 'settings',
        },
      },
      'company/register': 'register-company',
    },
  },
}; 