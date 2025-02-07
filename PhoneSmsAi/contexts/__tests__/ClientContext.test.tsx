import { renderHook, act } from '@testing-library/react-native';
import { jest } from '@jest/globals';
import { ClientProvider, useClients } from '../ClientContext';
import { AuthProvider } from '../AuthContext';
import { CompanyProvider } from '../CompanyContext';
import { supabase } from '../../lib/supabase';

// Mock data
const mockClient = {
  id: '1',
  name: 'Test Client',
  email: 'test@example.com',
  phone: '1234567890',
};

// Test wrapper component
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

  describe('Initial State', () => {
    it('should initialize with empty clients array', async () => {
      const { result } = renderHook(() => useClients(), { wrapper });
      expect(result.current.clients).toEqual([]);
    });

    it('should start with loading state', () => {
      const { result } = renderHook(() => useClients(), { wrapper });
      expect(result.current.loading).toBe(true);
    });

    it('should initialize with null error', () => {
      const { result } = renderHook(() => useClients(), { wrapper });
      expect(result.current.error).toBeNull();
    });
  });

  describe('CRUD Operations', () => {
    describe('Add Client', () => {
      it('should successfully add a client', async () => {
        const mockResponse = { data: mockClient, error: null };
        jest.spyOn(supabase, 'from').mockImplementationOnce(() => ({
          insert: jest.fn().mockResolvedValueOnce(mockResponse),
          select: jest.fn().mockResolvedValueOnce(mockResponse),
        }));

        const { result } = renderHook(() => useClients(), { wrapper });

        await act(async () => {
          await result.current.addClient(mockClient);
        });

        expect(result.current.clients).toContainEqual(mockClient);
        expect(result.current.error).toBeNull();
      });

      it('should handle validation errors', async () => {
        const mockError = { message: 'Validation error' };
        jest.spyOn(supabase, 'from').mockImplementationOnce(() => ({
          insert: jest
            .fn()
            .mockResolvedValueOnce({ data: null, error: mockError }),
          select: jest
            .fn()
            .mockResolvedValueOnce({ data: null, error: mockError }),
        }));

        const { result } = renderHook(() => useClients(), { wrapper });

        await act(async () => {
          await result.current.addClient(mockClient);
        });

        expect(result.current.error).toBe(mockError.message);
      });
    });

    describe('Update Client', () => {
      it('should successfully update a client', async () => {
        const updatedClient = { ...mockClient, name: 'Updated Name' };
        const mockResponse = { data: updatedClient, error: null };

        jest.spyOn(supabase, 'from').mockImplementationOnce(() => ({
          update: jest.fn().mockResolvedValueOnce(mockResponse),
          eq: jest.fn().mockReturnThis(),
          select: jest.fn().mockResolvedValueOnce(mockResponse),
        }));

        const { result } = renderHook(() => useClients(), { wrapper });

        await act(async () => {
          await result.current.updateClient(updatedClient);
        });

        expect(result.current.clients).toContainEqual(updatedClient);
        expect(result.current.error).toBeNull();
      });

      it('should handle non-existent client update', async () => {
        const mockError = { message: 'Client not found' };
        jest.spyOn(supabase, 'from').mockImplementationOnce(() => ({
          update: jest
            .fn()
            .mockResolvedValueOnce({ data: null, error: mockError }),
          eq: jest.fn().mockReturnThis(),
          select: jest
            .fn()
            .mockResolvedValueOnce({ data: null, error: mockError }),
        }));

        const { result } = renderHook(() => useClients(), { wrapper });

        await act(async () => {
          await result.current.updateClient(mockClient);
        });

        expect(result.current.error).toBe(mockError.message);
      });
    });

    describe('Delete Client', () => {
      it('should successfully delete a client', async () => {
        const mockResponse = { data: {}, error: null };
        jest.spyOn(supabase, 'from').mockImplementationOnce(() => ({
          delete: jest.fn().mockResolvedValueOnce(mockResponse),
          eq: jest.fn().mockReturnThis(),
        }));

        const { result } = renderHook(() => useClients(), { wrapper });

        await act(async () => {
          await result.current.deleteClient(mockClient.id);
        });

        expect(result.current.clients).not.toContainEqual(mockClient);
        expect(result.current.error).toBeNull();
      });

      it('should handle non-existent client deletion', async () => {
        const mockError = { message: 'Client not found' };
        jest.spyOn(supabase, 'from').mockImplementationOnce(() => ({
          delete: jest
            .fn()
            .mockResolvedValueOnce({ data: null, error: mockError }),
          eq: jest.fn().mockReturnThis(),
        }));

        const { result } = renderHook(() => useClients(), { wrapper });

        await act(async () => {
          await result.current.deleteClient('non-existent-id');
        });

        expect(result.current.error).toBe(mockError.message);
      });
    });
  });

  describe('Search Functionality', () => {
    it('should search clients successfully', async () => {
      const mockResponse = { data: [mockClient], error: null };
      jest.spyOn(supabase, 'from').mockImplementationOnce(() => ({
        select: jest.fn().mockResolvedValueOnce(mockResponse),
        textSearch: jest.fn().mockReturnThis(),
      }));

      const { result } = renderHook(() => useClients(), { wrapper });

      await act(async () => {
        await result.current.searchClients('Test');
      });

      expect(result.current.clients).toEqual([mockClient]);
      expect(result.current.error).toBeNull();
    });

    it('should handle empty search results', async () => {
      const mockResponse = { data: [], error: null };
      jest.spyOn(supabase, 'from').mockImplementationOnce(() => ({
        select: jest.fn().mockResolvedValueOnce(mockResponse),
        textSearch: jest.fn().mockReturnThis(),
      }));

      const { result } = renderHook(() => useClients(), { wrapper });

      await act(async () => {
        await result.current.searchClients('NonExistent');
      });

      expect(result.current.clients).toEqual([]);
      expect(result.current.error).toBeNull();
    });

    it('should handle special characters in search', async () => {
      const mockResponse = { data: [], error: null };
      jest.spyOn(supabase, 'from').mockImplementationOnce(() => ({
        select: jest.fn().mockResolvedValueOnce(mockResponse),
        textSearch: jest.fn().mockReturnThis(),
      }));

      const { result } = renderHook(() => useClients(), { wrapper });

      await act(async () => {
        await result.current.searchClients('Test@#$%');
      });

      expect(result.current.error).toBeNull();
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors', async () => {
      const mockError = { message: 'Network error' };
      jest.spyOn(supabase, 'from').mockImplementationOnce(() => ({
        select: jest.fn().mockRejectedValueOnce(mockError),
      }));

      const { result } = renderHook(() => useClients(), { wrapper });

      await act(async () => {
        await result.current.fetchClients();
      });

      expect(result.current.error).toBe(mockError.message);
    });

    it('should handle database errors', async () => {
      const mockError = { message: 'Database error' };
      jest.spyOn(supabase, 'from').mockImplementationOnce(() => ({
        select: jest
          .fn()
          .mockResolvedValueOnce({ data: null, error: mockError }),
      }));

      const { result } = renderHook(() => useClients(), { wrapper });

      await act(async () => {
        await result.current.fetchClients();
      });

      expect(result.current.error).toBe(mockError.message);
    });

    it('should handle authorization errors', async () => {
      const mockError = { message: 'Not authorized' };
      jest.spyOn(supabase, 'from').mockImplementationOnce(() => ({
        select: jest
          .fn()
          .mockResolvedValueOnce({ data: null, error: mockError }),
      }));

      const { result } = renderHook(() => useClients(), { wrapper });

      await act(async () => {
        await result.current.fetchClients();
      });

      expect(result.current.error).toBe(mockError.message);
    });
  });
});
