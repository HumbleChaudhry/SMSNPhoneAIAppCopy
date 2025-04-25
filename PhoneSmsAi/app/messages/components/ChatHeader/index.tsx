import React, { useState, useMemo } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text, IconButton } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { styles } from './styles';
import ProfileModal from './ProfileModal';
import UnsavedContactModal from './UnsavedContactModal';
import { ChatTheme, Client } from '../../types';
import { useCallStore } from '../../../../src/stores/CallStore';
import CallScreen from '../../../components/call/CallScreen';

interface ChatHeaderProps {
  client: Client | null;
  chatTheme: ChatTheme;
  onOpenColorPicker: (colorType: keyof ChatTheme) => void;
  toggleMute: (clientId: string) => void;
  lastMessage?: any;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
  client,
  chatTheme,
  onOpenColorPicker,
  toggleMute,
  lastMessage,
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

  return (
    <SafeAreaView
      style={[
        styles.header,
        { backgroundColor: headerTheme.headerBackground || '#000000' },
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
          <Text style={styles.headerTitle}>{headerTitle}</Text>
          {headerSubtitle && (
            <Text style={styles.headerSubtitle}>{headerSubtitle}</Text>
          )}
        </TouchableOpacity>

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
