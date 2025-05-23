import React, { useState, useMemo } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text, IconButton, Badge } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { styles } from './styles';
import ProfileModal from './ProfileModal';
import UnsavedContactModal from './UnsavedContactModal';
import { ChatTheme, Client } from '../../types';
import { useCallStore } from '../../../../src/stores/CallStore';
import CallScreen from '../../../components/call/CallScreen';
import { supabase } from '../../../../lib/supabase';
import { useMessageStore } from '../../../../src/stores/MessageStore';
import { useClientStore } from '../../../../src/stores/ClientStore';

interface ChatHeaderProps {
  client: Client | null;
  chatTheme: ChatTheme;
  onOpenColorPicker: (colorType: keyof ChatTheme) => void;
  toggleMute: (clientId: string) => void;
  lastMessage?: any;
  needsHumanAttention?: boolean;
  onClearHumanAttention?: () => void;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
  client,
  chatTheme,
  onOpenColorPicker,
  toggleMute,
  lastMessage,
  needsHumanAttention = false,
  onClearHumanAttention,
}) => {
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);
  const [callModalVisible, setCallModalVisible] = useState(false);
  const { isCallActive, makeCall } = useCallStore();

  // Determine if this is an unsaved contact (phone number)
  const isUnsavedContact = client?.id?.startsWith('+') || false;

  // Get phone number for unknown clients
  const phoneNumber = isUnsavedContact
    ? client?.id
    : lastMessage?.direction === 'inbound'
    ? lastMessage?.from_number || lastMessage?.metadata?.from
    : lastMessage?.to_number || lastMessage?.metadata?.to;

  // For unknown clients, use phone number as the title
  const headerTitle = isUnsavedContact
    ? phoneNumber
    : client?.name || 'Unknown';
  const headerSubtitle = isUnsavedContact ? null : client?.phone;

  // CRITICAL FIX: For unknown clients (phone numbers), override the theme with default values
  const headerTheme = useMemo(() => {
    // Default blue theme
    const defaultTheme = {
      headerBackground: '#007AFF',
      bubbleOutgoing: '#007AFF',
      bubbleIncoming: '#E9E9EB',
      textOutgoing: '#FFFFFF',
      textIncoming: '#000000',
      background: '#FFFFFF',
    };

    // If this is an unsaved contact, always use the default theme
    if (isUnsavedContact) {
      return defaultTheme;
    }

    // Otherwise use the client's theme
    return chatTheme;
  }, [isUnsavedContact, chatTheme]);

  // Handle call button press - same functionality as FloatingCallButton
  const handleCallPress = async () => {
    // Make sure we have a valid phone number to call
    const numberToCall = client?.phone || phoneNumber;
    if (!numberToCall) return;

    // Strip any non-digit characters
    const cleanNumber = numberToCall.replace(/\D/g, '');
    if (cleanNumber.length < 10) return;

    // Format for US numbers
    const formattedNumber =
      cleanNumber.length === 10 ? `+1${cleanNumber}` : `+${cleanNumber}`;

    // Initiate call using CallStore
    const success = await makeCall(formattedNumber, undefined, client?.company_id);

    if (success) {
      setCallModalVisible(true);
    }
  };

  const handleDismissCallModal = () => {
    // Only hide the modal, don't end the call
    setCallModalVisible(false);
  };

  // Function to handle clearing human attention status
  const handleClearHumanAttention = async () => {
    if (!client || isUnsavedContact) return;

    try {
      console.log('Clearing human attention status for client:', client.id);
      
      // IMMEDIATE UI UPDATE - update local state first for instant feedback
      useMessageStore.setState((state) => ({
        messages: state.messages.map((msg) => {
          // Clear human attention flags from messages for this conversation
          const isThisConversation = 
            (msg.client_id === client.id) ||
            (msg.from_number === client.phone) ||
            (msg.to_number === client.phone);
            
          if (isThisConversation && ((msg as any).needs_human || 
              (msg.metadata && ((msg.metadata as any).needs_human_attention || (msg.metadata as any).intent === 'needs_human')))) {
            
            const updatedMetadata = msg.metadata ? { ...msg.metadata } : undefined;
            if (updatedMetadata) {
              delete (updatedMetadata as any).needs_human_attention;
              if ((updatedMetadata as any).intent === 'needs_human') {
                delete (updatedMetadata as any).intent;
              }
            }
            
            return {
              ...msg,
              ...(msg as any).needs_human !== undefined && { needs_human: false },
              metadata: updatedMetadata
            } as any;
          }
          return msg;
        })
      }));

      // Update client store immediately
      useClientStore.setState((state) => ({
        clients: state.clients.map((c) => 
          c.id === client.id 
            ? { 
                ...c, 
                preferences: { 
                  ...(c.preferences || {}), 
                  aiAutoResponseEnabled: true 
                } 
              }
            : c
        )
      }));

      // Call the provided callback to update parent component immediately
      if (onClearHumanAttention) {
        onClearHumanAttention();
      }

      // Background database operations - don't await these to keep UI responsive
      Promise.all([
        // Update client preferences
        supabase
          .from('clients')
          .update({
            preferences: {
              ...(client.preferences || {}),
              aiAutoResponseEnabled: true
            }
          })
          .eq('id', client.id),

        // Clear needs_human flags
        supabase
          .from('messages')
          .update({ needs_human: false })
          .or(`and(from_number.eq.${client.phone}),and(to_number.eq.${client.phone}),and(client_id.eq.${client.id})`)
          .eq('needs_human', true),

        // Get and update messages with human attention metadata
        (async () => {
          const { data: messagesWithMetadata } = await supabase
            .from('messages')
            .select('id, metadata')
            .or(`and(from_number.eq.${client.phone}),and(to_number.eq.${client.phone}),and(client_id.eq.${client.id})`)
            .not('metadata', 'is', null);

          if (messagesWithMetadata) {
            const updatePromises = messagesWithMetadata
              .filter(msg => msg.metadata && 
                (msg.metadata.needs_human_attention || msg.metadata.intent === 'needs_human'))
              .map(msg => {
                const updatedMetadata = { ...msg.metadata };
                delete updatedMetadata.needs_human_attention;
                if (updatedMetadata.intent === 'needs_human') {
                  delete updatedMetadata.intent;
                }
                
                return supabase
                  .from('messages')
                  .update({ metadata: updatedMetadata })
                  .eq('id', msg.id);
              });

            return Promise.all(updatePromises);
          }
        })()
      ]).then(() => {
        console.log('Human attention cleared successfully in database');
      }).catch((error) => {
        console.error('Error clearing human attention in database:', error);
        // Don't revert UI state - user experience is more important than perfect consistency
      });
      
    } catch (error) {
      console.error('Error clearing human attention status:', error);
    }
  };

  // For debugging
  console.log('ChatHeader needsHumanAttention:', needsHumanAttention);

  return (
    <SafeAreaView
      style={[
        styles.header,
        { backgroundColor: needsHumanAttention ? '#e74c3c' : (headerTheme.headerBackground || '#000000') },
      ]}
    >
      <View style={styles.headerContent}>
        <IconButton
          icon="arrow-left"
          iconColor="white"
          onPress={() => router.back()}
        />

        <TouchableOpacity
          style={styles.headerTextContainer}
          onPress={() => {
            if (isUnsavedContact) {
              setShowUnsavedModal(true);
            } else if (client && !isUnsavedContact) {
              setShowProfileModal(true);
            }
          }}
        >
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>{headerTitle}</Text>
            {needsHumanAttention && (
              <View style={styles.humanAttentionIndicator}>
                <Text style={styles.humanAttentionText}>Human Attention</Text>
              </View>
            )}
          </View>
          {headerSubtitle && (
            <Text style={styles.headerSubtitle}>{headerSubtitle}</Text>
          )}
        </TouchableOpacity>

        {/* Always show phone button */}
        <IconButton
          icon="phone"
          iconColor="white"
          size={24}
          style={styles.phoneButton}
          onPress={handleCallPress}
        />
      </View>

      {/* Only show profile modal for saved clients */}
      {client && !isUnsavedContact && (
        <ProfileModal
          visible={showProfileModal}
          onDismiss={() => setShowProfileModal(false)}
          client={client}
          chatTheme={headerTheme}
          onOpenColorPicker={onOpenColorPicker}
          onToggleMute={toggleMute}
          needsHumanAttention={needsHumanAttention}
          onClearHumanAttention={handleClearHumanAttention}
        />
      )}

      {/* Show unsaved contact modal for phone numbers */}
      {phoneNumber && (isUnsavedContact || !client) && (
        <UnsavedContactModal
          visible={showUnsavedModal}
          onDismiss={() => setShowUnsavedModal(false)}
          phoneNumber={phoneNumber}
        />
      )}

      {/* Call screen modal */}
      <CallScreen
        visible={callModalVisible || isCallActive}
        onDismiss={handleDismissCallModal}
        fromNumber={client?.phone || phoneNumber}
        contact={client ? {
          id: client.id,
          name: client.name,
          phone: client.phone,
          avatar_url: (client as any).avatar_url
        } : undefined}
      />
    </SafeAreaView>
  );
};

export default ChatHeader;
