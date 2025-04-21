import React, { useState, useMemo } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text, IconButton } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { styles } from './styles';
import ProfileModal from './ProfileModal';
import UnsavedContactModal from './UnsavedContactModal';
import { ChatTheme, Client } from '../../types';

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
          onPress={() => {
            /* TODO: Implement call feature */
          }}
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
    </SafeAreaView>
  );
};

export default ChatHeader;
