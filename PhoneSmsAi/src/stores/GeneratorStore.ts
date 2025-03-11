import { create } from 'zustand';
import { supabase } from '../../lib/supabase';

export interface Generator {
  id: string;
  name: string;
  prompt: string;
  settings: any;
  is_active: boolean;
  created_at?: string;
  company_id: string;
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

interface GeneratorState {
  generators: Generator[];
  loading: boolean;
  error: string | null;
  fetchGenerators: (companyId: string) => Promise<void>;
  addGenerator: (generator: Omit<Generator, 'id' | 'created_at'>) => Promise<void>;
  updateGenerator: (id: string, updates: Partial<Generator>) => Promise<void>;
  deleteGenerator: (id: string) => Promise<void>;
  clearGenerators: () => void;
}

export const useGeneratorStore = create<GeneratorState>((set, get) => ({
  generators: [],
  loading: false,
  error: null,

  fetchGenerators: async (companyId: string) => {
    try {
      set({ loading: true, error: null });
      
      const { data, error } = await supabase
        .from('generators')
        .select(`
          *,
          generator_instances(
            id,
            client_id,
            last_run,
            is_active,
            clients:client_id(id, name)
          )
        `)
        .eq('company_id', companyId);

      if (error) throw error;
      
      // Transform data to match expected structure
      const transformedData = data.map(generator => ({
        ...generator,
        generator_instances: generator.generator_instances.map(instance => ({
          ...instance,
          client: instance.clients
        })) || []
      }));
      
      set({ generators: transformedData, loading: false });
    } catch (error) {
      console.error('Error fetching generators:', error);
      set({ error: error.message, loading: false });
    }
  },

  addGenerator: async (generator) => {
    try {
      set({ loading: true, error: null });
      
      const { data, error } = await supabase
        .from('generators')
        .insert(generator)
        .select()
        .single();

      if (error) throw error;
      
      set(state => ({ 
        generators: [...state.generators, { ...data, generator_instances: [] }],
        loading: false 
      }));
    } catch (error) {
      console.error('Error adding generator:', error);
      set({ error: error.message, loading: false });
    }
  },

  updateGenerator: async (id, updates) => {
    try {
      set({ loading: true, error: null });
      
      const { error } = await supabase
        .from('generators')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      
      set(state => ({ 
        generators: state.generators.map(g => 
          g.id === id ? { ...g, ...updates } : g
        ),
        loading: false 
      }));
    } catch (error) {
      console.error('Error updating generator:', error);
      set({ error: error.message, loading: false });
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
      
      set(state => ({ 
        generators: state.generators.filter(g => g.id !== id),
        loading: false 
      }));
    } catch (error) {
      console.error('Error deleting generator:', error);
      set({ error: error.message, loading: false });
    }
  },

  clearGenerators: () => {
    set({ generators: [], loading: false, error: null });
  }
})); 