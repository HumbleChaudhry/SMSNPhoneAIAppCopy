import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text, IconButton } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { styles } from './styles';
import ProfileModal from './ProfileModal';
import { ChatTheme, Client } from '../../types';

interface ChatHeaderProps {
  client: Client | null;
  chatTheme: ChatTheme;
  onOpenColorPicker: (colorType: keyof ChatTheme) => void;
  toggleMute: (clientId: string) => void;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({ 
  client, 
  chatTheme, 
  onOpenColorPicker,
  toggleMute
}) => {
  const [showProfileModal, setShowProfileModal] = useState(false);
  const isUnknownClient = client?.name?.startsWith('Unknown');

  const headerTitle = isUnknownClient ? client?.phone : client?.name;
  const headerSubtitle = !isUnknownClient && client?.phone;

  const activeColor = '#8F0B0B';

  return (
    <SafeAreaView style={[styles.header, { backgroundColor: chatTheme.headerBackground || '#000000' }]}>
      <View style={styles.headerContent}>
        <IconButton 
          icon="arrow-left" 
          iconColor="white" 
          onPress={() => router.back()} 
        />
        
        <TouchableOpacity 
          style={styles.headerTextContainer}
          onPress={() => client && setShowProfileModal(true)}
        >
          <Text style={styles.headerTitle}>{headerTitle}</Text>
          {headerSubtitle && (
            <Text style={styles.headerSubtitle}>{client.phone}</Text>
          )}
        </TouchableOpacity>

        <IconButton
          icon="phone"
          iconColor="white"
          onPress={() => {/* TODO: Implement call feature */}}
        />
      </View>

      <ProfileModal 
        visible={showProfileModal}
        onDismiss={() => setShowProfileModal(false)}
        client={client}
        chatTheme={chatTheme}
        onOpenColorPicker={onOpenColorPicker}
        onToggleMute={toggleMute}
      />
    </SafeAreaView>
  );
};

export default ChatHeader; 