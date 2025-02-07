import React from 'react';
import { renderHook, act } from '@testing-library/react-native';
import { ClientProvider, useClients } from '../ClientContext';
import { CompanyProvider } from '../CompanyContext';
import { AuthProvider } from '../AuthContext';
import { supabase } from '../../lib/supabase';

// Mock Supabase client
jest.mock('../../lib/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          order: jest.fn(() => ({
            data: [
              {
                id: '1',
                name: 'Test Client',
                email: 'test@example.com',
                phone: '1234567890',
              },
            ],
            error: null,
          })),
        })),
      })),
      insert: jest.fn(() => ({
        error: null,
      })),
      update: jest.fn(() => ({
        eq: jest.fn(() => ({
          error: null,
        })),
      })),
      delete: jest.fn(() => ({
        eq: jest.fn(() => ({
          error: null,
        })),
      })),
    })),
  },
}));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>
    <CompanyProvider>
      <ClientProvider>{children}</ClientProvider>
    </CompanyProvider>
  </AuthProvider>
);

describe('ClientContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with empty clients array', () => {
    const { result } = renderHook(() => useClients(), { wrapper });
    expect(result.current.clients).toEqual([]);
  });

  it('should handle loading state', () => {
    const { result } = renderHook(() => useClients(), { wrapper });
    expect(result.current.loading).toBeTruthy();
  });

  it('should handle error state', () => {
    const { result } = renderHook(() => useClients(), { wrapper });
    expect(result.current.error).toBeNull();
  });

  // Add more tests for CRUD operations
  it('should add a client', async () => {
    const { result } = renderHook(() => useClients(), { wrapper });
    const newClient = {
      name: 'New Client',
      email: 'new@example.com',
      phone: '0987654321',
      address: '',
      notes: '',
      tags: [],
      status: 'active',
      last_contact: '',
      next_contact: '',
      metadata: {},
    };

    await act(async () => {
      await result.current.addClient(newClient);
    });

    expect(supabase.from).toHaveBeenCalledWith('clients');
  });

  it('should update a client', async () => {
    const { result } = renderHook(() => useClients(), { wrapper });
    const updatedData = {
      name: 'Updated Client',
    };

    await act(async () => {
      await result.current.updateClient('1', updatedData);
    });

    expect(supabase.from).toHaveBeenCalledWith('clients');
  });

  it('should delete a client', async () => {
    const { result } = renderHook(() => useClients(), { wrapper });

    await act(async () => {
      await result.current.deleteClient('1');
    });

    expect(supabase.from).toHaveBeenCalledWith('clients');
  });

  it('should search clients', async () => {
    const { result } = renderHook(() => useClients(), { wrapper });

    await act(async () => {
      await result.current.searchClients('test');
    });

    expect(supabase.from).toHaveBeenCalledWith('clients');
  });
});
