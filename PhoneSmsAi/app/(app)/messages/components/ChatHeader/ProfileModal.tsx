import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Modal, Portal, Text, IconButton } from 'react-native-paper';
import { router } from 'expo-router';
import { ChatTheme, Client } from '../../types';
import { styles } from './styles';

interface ProfileModalProps {
  visible: boolean;
  onDismiss: () => void;
  client: Client | null;
  chatTheme: ChatTheme;
  onOpenColorPicker: (colorType: keyof ChatTheme) => void;
  onToggleMute: (clientId: string) => void;
}

const ProfileModal: React.FC<ProfileModalProps> = ({
  visible,
  onDismiss,
  client,
  chatTheme,
  onOpenColorPicker,
  onToggleMute,
}) => {
  const isMuted = client?.preferences?.muted || false;

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        contentContainerStyle={styles.profileModal}
      >
        <View style={styles.profileHeader}>
          <View style={styles.profileImageContainer}>
            <View style={styles.profileImagePlaceholder}>
              <Text style={styles.profileImageInitial}>
                {client?.name?.[0]?.toUpperCase() || '?'}
              </Text>
            </View>
          </View>
          <Text style={styles.profileName}>{client?.name || client?.phone}</Text>
          <Text style={styles.profilePhone}>{client?.phone}</Text>
        </View>

        <View style={styles.profileActions}>
          <TouchableOpacity 
            style={styles.profileAction}
            onPress={() => client && router.push(`/clients/${client.id}`)}
          >
            <IconButton icon="account" size={24} />
            <Text>Profile</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.profileAction}
            onPress={() => {
              onDismiss();
              // TODO: Implement search
            }}
          >
            <IconButton icon="magnify" size={24} />
            <Text>Search</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.profileAction}
            onPress={() => client && onToggleMute(client.id)}
          >
            <IconButton icon={isMuted ? "bell-off" : "bell"} size={24} />
            <Text>{isMuted ? "Unmute" : "Mute"}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.themeSection}>
          <Text style={styles.sectionTitle}>Chat Theme</Text>
          {/* Color picker options */}
        </View>
      </Modal>
    </Portal>
  );
};

export default ProfileModal; 