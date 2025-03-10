import { create } from 'zustand';
import { supabase } from '../../lib/supabase';
import { useCompanyStore } from './CompanyStore';

export interface GeneratorSettings {
  frequency?: 'daily' | 'weekly' | 'monthly';
  dayOfWeek?: number;
  timeOfDay?: string;
  [key: string]: any;
}

export interface Generator {
  id: string;
  name: string;
  prompt: string;
  settings: GeneratorSettings;
  is_active: boolean;
  company_id: string;
  created_at: string;
  generator_instances: {
    id: string;
    client_id: string;
    client: {
      id: string;
      name: string;
    };
    last_run?: string;
    is_active?: boolean;
  }[];
}

interface GeneratorStore {
  generators: Generator[];
  loading: boolean;
  error: string | null;
  
  // Fetch generators for the current company
  fetchGenerators: () => Promise<Generator[]>;
  
  // Create a new generator
  createGenerator: (generator: Partial<Generator>) => Promise<Generator>;
  
  // Update an existing generator
  updateGenerator: (id: string, updates: Partial<Generator>) => Promise<Generator>;
  
  // Delete a generator
  deleteGenerator: (id: string) => Promise<void>;
  
  // Add a client to a generator
  addClientToGenerator: (generatorId: string, clientId: string) => Promise<void>;
  
  // Remove a client from a generator
  removeClientFromGenerator: (generatorId: string, clientId: string) => Promise<void>;
  
  // Toggle a generator's active status
  toggleGeneratorActive: (id: string, isActive: boolean) => Promise<void>;
}

export const useGeneratorStore = create<GeneratorStore>((set, get) => ({
  generators: [],
  loading: false,
  error: null,
  
  fetchGenerators: async () => {
    const currentCompany = useCompanyStore.getState().currentCompany;
    if (!currentCompany) {
      set({ error: 'No company selected' });
      return [];
    }
    
    try {
      set({ loading: true, error: null });
      
      const { data, error } = await supabase
        .from('generators')
        .select(`
          *,
          generator_instances (
            id,
            client_id,
            client:clients (
              id,
              name
            ),
            last_run,
            is_active
          )
        `)
        .eq('company_id', currentCompany.id);
      
      if (error) throw error;
      
      set({ 
        generators: data || [], 
        loading: false 
      });
      
      return data || [];
    } catch (error) {
      console.error('Error fetching generators:', error);
      set({ 
        error: error instanceof Error ? error.message : 'Failed to load generators', 
        loading: false 
      });
      return [];
    }
  },
  
  createGenerator: async (generator) => {
    const currentCompany = useCompanyStore.getState().currentCompany;
    if (!currentCompany) throw new Error('No company selected');
    
    try {
      set({ loading: true, error: null });
      
      const newGenerator = {
        ...generator,
        company_id: currentCompany.id,
        is_active: generator.is_active ?? true,
      };
      
      const { data, error } = await supabase
        .from('generators')
        .insert(newGenerator)
        .select()
        .single();
      
      if (error) throw error;
      
      // Update the local store
      set(state => ({
        generators: [...state.generators, { ...data, generator_instances: [] }],
        loading: false
      }));
      
      return data;
    } catch (error) {
      console.error('Error creating generator:', error);
      set({ 
        error: error instanceof Error ? error.message : 'Failed to create generator', 
        loading: false 
      });
      throw error;
    }
  },
  
  updateGenerator: async (id, updates) => {
    try {
      set({ loading: true, error: null });
      
      const { data, error } = await supabase
        .from('generators')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      
      // Update the local store
      set(state => ({
        generators: state.generators.map(gen => 
          gen.id === id ? { ...gen, ...data } : gen
        ),
        loading: false
      }));
      
      return data;
    } catch (error) {
      console.error('Error updating generator:', error);
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update generator', 
        loading: false 
      });
      throw error;
    }
  },
  
  deleteGenerator: async (id) => {
    try {
      set({ loading: true, error: null });
      
      const { error } = await supabase
        .from('generators')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      // Update the local store
      set(state => ({
        generators: state.generators.filter(gen => gen.id !== id),
        loading: false
      }));
    } catch (error) {
      console.error('Error deleting generator:', error);
      set({ 
        error: error instanceof Error ? error.message : 'Failed to delete generator', 
        loading: false 
      });
      throw error;
    }
  },
  
  addClientToGenerator: async (generatorId, clientId) => {
    try {
      set({ loading: true, error: null });
      
      const { data, error } = await supabase
        .from('generator_instances')
        .insert({
          generator_id: generatorId,
          client_id: clientId,
          is_active: true
        })
        .select()
        .single();
      
      if (error) throw error;
      
      // Get client info to add to local store
      const { data: clientData, error: clientError } = await supabase
        .from('clients')
        .select('id, name')
        .eq('id', clientId)
        .single();
      
      if (clientError) throw clientError;
      
      // Update the local store
      set(state => ({
        generators: state.generators.map(gen => 
          gen.id === generatorId 
            ? { 
                ...gen, 
                generator_instances: [
                  ...gen.generator_instances, 
                  {
                    ...data,
                    client: clientData
                  }
                ]
              } 
            : gen
        ),
        loading: false
      }));
    } catch (error) {
      console.error('Error adding client to generator:', error);
      set({ 
        error: error instanceof Error ? error.message : 'Failed to add client to generator', 
        loading: false 
      });
      throw error;
    }
  },
  
  removeClientFromGenerator: async (generatorId, clientId) => {
    try {
      set({ loading: true, error: null });
      
      const { error } = await supabase
        .from('generator_instances')
        .delete()
        .eq('generator_id', generatorId)
        .eq('client_id', clientId);
      
      if (error) throw error;
      
      // Update the local store
      set(state => ({
        generators: state.generators.map(gen => 
          gen.id === generatorId 
            ? { 
                ...gen, 
                generator_instances: gen.generator_instances.filter(
                  instance => instance.client_id !== clientId
                )
              } 
            : gen
        ),
        loading: false
      }));
    } catch (error) {
      console.error('Error removing client from generator:', error);
      set({ 
        error: error instanceof Error ? error.message : 'Failed to remove client from generator', 
        loading: false 
      });
      throw error;
    }
  },
  
  toggleGeneratorActive: async (id, isActive) => {
    try {
      set({ loading: true, error: null });
      
      const { error } = await supabase
        .from('generators')
        .update({ is_active: isActive })
        .eq('id', id);
      
      if (error) throw error;
      
      // Update the local store
      set(state => ({
        generators: state.generators.map(gen => 
          gen.id === id ? { ...gen, is_active: isActive } : gen
        ),
        loading: false
      }));
    } catch (error) {
      console.error('Error toggling generator status:', error);
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update generator status', 
        loading: false 
      });
      throw error;
    }
  }
})); 