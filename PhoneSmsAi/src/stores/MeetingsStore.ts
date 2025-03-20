import { create } from 'zustand';
import { supabase } from '../../lib/supabase';
import { startOfDay, addDays, addMonths } from 'date-fns';

interface Meeting {
  id: string;
  client_id: string;
  meeting_type_id: string;
  meeting_time: string;
  duration: number;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  notes?: string;
  client_name?: string;
  meeting_type_name?: string;
  meeting_type_duration?: number;
  meeting_type_color?: string;
  location?: string;
  is_virtual?: boolean;
  meeting_link?: string;
  title?: string;
}

interface MeetingsState {
  meetings: Meeting[];
  isLoading: boolean;
  error: string | null;
  fetchMeetings: (companyId: string, startDate: Date, endDate: Date) => Promise<void>;
  subscribeToMeetings: (companyId: string) => void;
  unsubscribeFromMeetings: () => void;
}

let meetingsSubscription: ReturnType<typeof supabase.channel> | null = null;

export const useMeetingsStore = create<MeetingsState>((set, get) => ({
  meetings: [],
  isLoading: false,
  error: null,

  fetchMeetings: async (companyId: string, startDate: Date, endDate: Date) => {
    try {
      const { data, error } = await supabase
        .from('meetings')
        .select(`
          *,
          clients:client_id(id, name, phone),
          meeting_types:meeting_type_id(id, name, duration, color, description)
        `)
        .eq('company_id', companyId)
        .gte('meeting_time', startOfDay(startDate).toISOString())
        .lt('meeting_time', endDate.toISOString())
        .order('meeting_time', { ascending: true });

      if (error) throw error;

      const formattedMeetings = data.map(meeting => ({
        id: meeting.id,
        client_id: meeting.client_id,
        meeting_type_id: meeting.meeting_type_id,
        meeting_time: meeting.meeting_time,
        duration: meeting.duration,
        status: meeting.status,
        notes: meeting.notes,
        location: meeting.location,
        is_virtual: meeting.is_virtual,
        meeting_link: meeting.meeting_link,
        client_name: meeting.clients?.name || 'Unknown Client',
        meeting_type_name: meeting.meeting_types?.name || 'Unknown Service',
        meeting_type_duration: meeting.meeting_types?.duration || 60,
        meeting_type_color: meeting.meeting_types?.color || '#8F0B0B',
        title: meeting.title,
      }));

      set({ meetings: formattedMeetings, error: null });
    } catch (error) {
      console.error('Error fetching meetings:', error);
      set({ error: 'Failed to fetch meetings' });
    }
  },

  subscribeToMeetings: (companyId: string) => {
    if (meetingsSubscription) {
      supabase.removeChannel(meetingsSubscription);
    }

    meetingsSubscription = supabase
      .channel('meetings-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'meetings',
          filter: `company_id=eq.${companyId}`,
        },
        async () => {
          // Fetch next 3 months of meetings when changes occur
          const startDate = new Date();
          const endDate = addMonths(startDate, 3);
          await get().fetchMeetings(companyId, startDate, endDate);
        }
      )
      .subscribe();
  },

  unsubscribeFromMeetings: () => {
    if (meetingsSubscription) {
      supabase.removeChannel(meetingsSubscription);
      meetingsSubscription = null;
    }
  },
})); 