import { create } from 'zustand';
import { makeVoiceCall, endCall, getCallStatus, muteCall, addParticipant } from '../services/twilio.service';
import { formatPhoneNumber } from '../../utils/phoneFormatter';
import { supabase } from '../../lib/supabase';

export interface CallParticipant {
  sid: string;
  status: string;
  muted: boolean;
  hold: boolean;
  dateCreated: string;
  label?: string;
}

export interface IncomingCall {
  callSid: string;
  fromNumber: string;
  toNumber: string;
  timestamp: number;
  contactInfo?: {
    id?: string;
    name?: string;
    avatar_url?: string;
  };
}

export interface CallState {
  isCallActive: boolean;
  callSid: string | null;
  callStatus: string | null;
  callDuration: number;
  isMuted: boolean;
  isSpeakerOn: boolean;
  participants: CallParticipant[];
  toNumber: string;
  fromNumber: string;
  error: string | null;
  statusTimer: ReturnType<typeof setInterval> | null;
  durationTimer: ReturnType<typeof setInterval> | null;
  incomingCall: IncomingCall | null;
  pollingInterval: ReturnType<typeof setInterval> | null;
  
  // Actions
  makeCall: (to: string, from?: string, companyId?: string) => Promise<boolean>;
  endCurrentCall: () => Promise<boolean>;
  toggleMute: () => Promise<boolean>;
  toggleSpeaker: () => void;
  addCallParticipant: (number: string) => Promise<boolean>;
  refreshCallStatus: () => Promise<void>;
  resetCallState: () => void;
  startTimers: () => void;
  stopTimers: () => void;
  
  // Incoming call handlers
  startPollingForIncomingCalls: () => void;
  stopPollingForIncomingCalls: () => void;
  checkForIncomingCalls: () => Promise<void>;
  acceptIncomingCall: () => Promise<boolean>;
  rejectIncomingCall: () => Promise<boolean>;
  clearIncomingCall: () => void;
  
  // Method to detect existing incoming calls
  checkExistingCalls: () => Promise<boolean>;
}

export const useCallStore = create<CallState>((set, get) => ({
  isCallActive: false,
  callSid: null,
  callStatus: null,
  callDuration: 0,
  isMuted: false,
  isSpeakerOn: false,
  participants: [],
  toNumber: '',
  fromNumber: '',
  error: null,
  statusTimer: null,
  durationTimer: null,
  incomingCall: null,
  pollingInterval: null,

  makeCall: async (to, from, companyId) => {
    try {
      // Format the phone number
      let formattedNumber = to;
      if (!to.startsWith('+')) {
        formattedNumber = '+1' + to.replace(/\D/g, '');
      }

      const result = await makeVoiceCall(formattedNumber, from, companyId);
      
      if (result.success && result.callSid) {
        set({
          isCallActive: true,
          callSid: result.callSid,
          callStatus: 'initiated',
          toNumber: formattedNumber,
          fromNumber: from || '',
          error: null
        });

        // Start timers
        get().startTimers();
        return true;
      } else {
        set({ error: result.error || 'Failed to initiate call' });
        return false;
      }
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Error initiating call' });
      return false;
    }
  },

  endCurrentCall: async () => {
    const { callSid } = get();
    
    if (!callSid) {
      return false;
    }

    try {
      const result = await endCall(callSid);
      
      if (result.success) {
        // Stop timers
        get().stopTimers();
        
        set({
          isCallActive: false,
          callStatus: 'completed'
        });
        return true;
      } else {
        set({ error: result.error || 'Failed to end call' });
        return false;
      }
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Error ending call' });
      return false;
    }
  },

  toggleMute: async () => {
    const { callSid, isMuted } = get();
    
    if (!callSid) {
      return false;
    }

    try {
      const result = await muteCall(callSid, !isMuted);
      
      if (result.success) {
        set({ isMuted: !isMuted });
        return true;
      } else {
        set({ error: result.error || 'Failed to toggle mute' });
        return false;
      }
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Error toggling mute' });
      return false;
    }
  },

  toggleSpeaker: () => {
    const { isSpeakerOn } = get();
    set({ isSpeakerOn: !isSpeakerOn });
  },

  addCallParticipant: async (number) => {
    const { callSid } = get();
    
    if (!callSid) {
      return false;
    }

    // Format the phone number
    let formattedNumber = number;
    if (!number.startsWith('+')) {
      formattedNumber = '+1' + number.replace(/\D/g, '');
    }

    try {
      const result = await addParticipant(callSid, formattedNumber);
      
      if (result.success) {
        // We'll get the updated participant list in the next status refresh
        await get().refreshCallStatus();
        return true;
      } else {
        set({ error: result.error || 'Failed to add participant' });
        return false;
      }
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Error adding participant' });
      return false;
    }
  },

  refreshCallStatus: async () => {
    const { callSid } = get();
    
    if (!callSid) {
      return;
    }

    try {
      const result = await getCallStatus(callSid);
      
      if (result.success) {
        const { status, participants } = result;
        
        // Format participants with labels
        const formattedParticipants = participants?.map(p => ({
          ...p,
          label: formatPhoneNumber(p.sid.split(':').pop() || '')
        })) || [];

        set({
          callStatus: status,
          participants: formattedParticipants
        });

        // If call is completed, stop timers and reset state
        if (status === 'completed' || status === 'failed' || status === 'busy' || status === 'no-answer' || status === 'canceled') {
          get().stopTimers();
          
          // Wait a bit before resetting the call state to show the final status
          setTimeout(() => {
            get().resetCallState();
          }, 3000);
        }
      }
    } catch (error) {
      console.error('Error refreshing call status:', error);
    }
  },

  startTimers: () => {
    const { statusTimer, durationTimer } = get();
    
    // Clear existing timers if they exist
    if (statusTimer) clearInterval(statusTimer);
    if (durationTimer) clearInterval(durationTimer);
    
    // Start status timer - check call status every 3 seconds
    const newStatusTimer = setInterval(() => {
      get().refreshCallStatus();
    }, 3000);
    
    // Start duration timer - increment call duration every second
    const newDurationTimer = setInterval(() => {
      set(state => ({
        callDuration: state.callDuration + 1
      }));
    }, 1000);
    
    set({
      statusTimer: newStatusTimer,
      durationTimer: newDurationTimer,
      callDuration: 0
    });
  },

  stopTimers: () => {
    const { statusTimer, durationTimer } = get();
    
    if (statusTimer) clearInterval(statusTimer);
    if (durationTimer) clearInterval(durationTimer);
    
    set({
      statusTimer: null,
      durationTimer: null
    });
  },

  resetCallState: () => {
    get().stopTimers();
    
    set({
      isCallActive: false,
      callSid: null,
      callStatus: null,
      callDuration: 0,
      isMuted: false,
      isSpeakerOn: false,
      participants: [],
      toNumber: '',
      fromNumber: '',
      error: null
    });
  },
  
  startPollingForIncomingCalls: () => {
    const { pollingInterval } = get();
    
    // Clear existing interval if it exists
    if (pollingInterval) clearInterval(pollingInterval);
    
    // Check for incoming calls more frequently (every 2 seconds)
    console.log('Starting polling for incoming calls');
    const newInterval = setInterval(() => {
      get().checkForIncomingCalls();
    }, 2000);
    
    set({ pollingInterval: newInterval });
    
    // Also check immediately
    get().checkForIncomingCalls();
  },
  
  stopPollingForIncomingCalls: () => {
    const { pollingInterval } = get();
    
    if (pollingInterval) clearInterval(pollingInterval);
    
    set({ pollingInterval: null });
  },
  
  // Method to detect existing incoming calls
  checkExistingCalls: async () => {
    try {
      // This is critical - we'll directly check the database for incoming calls
      console.log('Performing direct DB check for any incoming calls...');
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;
      
      // Get the most recent incoming call
      const { data: calls, error } = await supabase.rpc('find_incoming_calls', { 
        user_id_param: user.id
      });
      
      if (error) {
        console.error('Error checking for calls:', error);
        return false;
      }
      
      if (!calls || calls.length === 0) {
        console.log('No incoming calls found');
        return false;
      }
      
      // Get the most recent call
      const call = calls[0];
      console.log('Found incoming call via direct check:', call);
      
      // Set as incoming call
      const { incomingCall } = get();
      if (incomingCall?.callSid !== call.call_sid) {
        console.log('Setting new incoming call from direct check');
        
        // Try to look up contact info
        let contactInfo: { id?: string; name?: string; avatar_url?: string } | undefined = undefined;
        try {
          const { data: contacts } = await supabase
            .from('contacts')
            .select('id, name, avatar_url')
            .eq('phone', call.from_number.replace(/\D/g, '').slice(-10))
            .limit(1);
            
          if (contacts && contacts.length > 0) {
            contactInfo = contacts[0];
          }
        } catch (e) {
          console.error('Error finding contact:', e);
        }
        
        set({
          incomingCall: {
            callSid: call.call_sid,
            fromNumber: call.from_number,
            toNumber: call.to_number,
            timestamp: new Date().getTime(),
            contactInfo
          }
        });
        return true;
      }
      
      return false;
    } catch (e) {
      console.error('Error in checkExistingCalls:', e);
      return false;
    }
  },

  checkForIncomingCalls: async () => {
    try {
      console.log('Checking for incoming calls...');
      
      // First try direct check method
      const foundCall = await get().checkExistingCalls();
      if (foundCall) return;
      
      // Get user sessions
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.log('No authenticated user, skipping call check');
        return;
      }
      
      // Check for incoming calls in the database
      console.log('Querying for ringing calls for user:', user.id);
      const { data: incomingCalls, error } = await supabase
        .from('call_logs')
        .select('call_sid, from_number, to_number, created_at, company_id, direction, status')
        .eq('user_id', user.id)
        .eq('status', 'ringing')
        .order('created_at', { ascending: false })
        .limit(5);
      
      if (error) {
        console.error('Error fetching call logs:', error);
        return;
      }
      
      console.log(`Found ${incomingCalls?.length || 0} ringing calls`);
      
      if (!incomingCalls || incomingCalls.length === 0) {
        // No incoming calls, clear any existing one
        if (get().incomingCall) {
          console.log('Clearing existing incoming call notification');
          set({ incomingCall: null });
        }
        return;
      }
      
      // Find the first inbound call (if there are multiple)
      const inboundCalls = incomingCalls.filter(call => call.direction === 'inbound');
      if (inboundCalls.length === 0) {
        console.log('No inbound calls found among ringing calls');
        if (get().incomingCall) {
          set({ incomingCall: null });
        }
        return;
      }
      
      const call = inboundCalls[0];
      console.log('Found incoming call:', call);
      
      // If we already have this call, do nothing
      if (get().incomingCall?.callSid === call.call_sid) {
        console.log('Already showing notification for this call');
        return;
      }
      
      // Try to look up contact info for the caller
      let contactInfo;
      try {
        console.log('Looking up contact info for phone number:', call.from_number);
        // Clean the phone number to match our contact storage format
        const cleanedPhone = call.from_number.replace(/\D/g, '').slice(-10);
        console.log('Cleaned phone number for lookup:', cleanedPhone);
        
        const { data: contacts } = await supabase
          .from('contacts')
          .select('id, name, avatar_url')
          .eq('phone', cleanedPhone)
          .limit(1);
          
        if (contacts && contacts.length > 0) {
          contactInfo = contacts[0];
          console.log('Found contact info:', contactInfo);
        } else {
          console.log('No contact found for this number');
        }
      } catch (contactError) {
        console.error('Error fetching contact info:', contactError);
      }
      
      console.log('Setting incoming call notification with callSid:', call.call_sid);
      // Set the new incoming call
      set({
        incomingCall: {
          callSid: call.call_sid,
          fromNumber: call.from_number,
          toNumber: call.to_number,
          timestamp: new Date().getTime(),
          contactInfo
        }
      });
      
    } catch (error) {
      console.error('Error checking for incoming calls:', error);
    }
  },
  
  acceptIncomingCall: async () => {
    const { incomingCall } = get();
    
    if (!incomingCall) {
      return false;
    }
    
    try {
      // Set call as active
      set({
        isCallActive: true,
        callSid: incomingCall.callSid,
        callStatus: 'in-progress',
        toNumber: incomingCall.toNumber,
        fromNumber: incomingCall.fromNumber,
        incomingCall: null
      });
      
      // Start timers
      get().startTimers();
      
      // TODO: Implement actual call acceptance via API
      
      return true;
    } catch (error) {
      console.error('Error accepting call:', error);
      return false;
    }
  },
  
  rejectIncomingCall: async () => {
    const { incomingCall } = get();
    
    if (!incomingCall) {
      return false;
    }
    
    try {
      // Update call status in database
      await supabase
        .from('call_logs')
        .update({ status: 'rejected' })
        .eq('call_sid', incomingCall.callSid);
      
      // Clear incoming call
      set({ incomingCall: null });
      
      // TODO: Implement actual call rejection via API
      
      return true;
    } catch (error) {
      console.error('Error rejecting call:', error);
      return false;
    }
  },
  
  clearIncomingCall: () => {
    set({ incomingCall: null });
  }
})); 