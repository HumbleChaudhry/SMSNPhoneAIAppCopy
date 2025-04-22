import React, { useState } from 'react';
import { View, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Modal, Portal, Text, IconButton } from 'react-native-paper';
import { router } from 'expo-router';
import { ChatTheme, Client } from '../../types';
import NotificationsModal from './NotificationsModal';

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
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationPreferences, setNotificationPreferences] = useState({
    muteMessages: isMuted,
    muteCalls: false,
    hidePreview: false,
  });

  const handlePreferenceUpdate = async (key: string, value: boolean) => {
    setNotificationPreferences(prev => ({
      ...prev,
      [key]: value
    }));
    
    if (key === 'muteMessages') {
      onToggleMute(client?.id || '');
    }
  };

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        contentContainerStyle={styles.profileModal}
      >
        {/* Add back button at the top */}
        <View style={styles.header}>
          <IconButton 
            icon="arrow-left" 
            size={24}
            iconColor="#fff"
            onPress={() => {
              onDismiss();
              router.back();
            }}
          />
        </View>

        {/* Profile Section */}
        <View style={styles.profileSection}>
          <View style={styles.profileImageContainer}>
            <View style={[styles.profileImage, styles.profileImagePlaceholder]}>
              <Text style={styles.profileImageInitial}>
                {client?.name?.[0]?.toUpperCase() || '?'}
              </Text>
            </View>
          </View>
          <Text style={styles.profileName}>{client?.name || 'Unknown'}</Text>
          <Text style={styles.profilePhone}>{client?.phone}</Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => {
              onDismiss();
              router.push(`/clients/${client?.id}`);
            }}
          >
            <IconButton 
              icon="account" 
              size={28} 
              iconColor="#fff"
            />
            <Text style={styles.actionButtonText}>Profile</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => {
              onDismiss();
              // TODO: Implement search functionality
            }}
          >
            <IconButton 
              icon="magnify" 
              size={28} 
              iconColor="#fff"
            />
            <Text style={styles.actionButtonText}>Search</Text>
          </TouchableOpacity>
        </View>

        {/* Options List */}
        <View style={styles.optionsList}>
          <TouchableOpacity 
            style={styles.optionItem}
            onPress={() => {
              onDismiss();
              router.push(`/messages/theme/${client?.id}`);
            }}
          >
            <IconButton 
              icon="palette" 
              size={24}
              iconColor="#fff"
            />
            <View style={styles.optionTextContainer}>
              <Text style={styles.optionText}>Chat Theme</Text>
              <Text style={styles.optionSubtext}>Customize chat colors</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.optionItem}
            onPress={() => setShowNotifications(true)}
          >
            <IconButton 
              icon="bell" 
              size={24}
              iconColor="#fff"
            />
            <View style={styles.optionTextContainer}>
              <Text style={styles.optionText}>Notifications</Text>
              <Text style={styles.optionSubtext}>
                {isMuted ? 'Notifications are muted' : 'Customize notifications'}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.optionItem}>
            <IconButton 
              icon="dots-horizontal" 
              size={24}
              iconColor="#fff"
            />
            <View style={styles.optionTextContainer}>
              <Text style={styles.optionText}>More options</Text>
              <Text style={styles.optionSubtext}>Block, report, etc.</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Media Section */}
        <View style={styles.mediaSection}>
          <Text style={styles.sectionTitle}>Media & Files</Text>
          <View style={styles.mediaGrid}>
            {/* We'll implement this with actual attachments */}
            {[1, 2, 3].map((item) => (
              <View key={item} style={styles.mediaItem} />
            ))}
          </View>
        </View>

        <NotificationsModal
          visible={showNotifications}
          onDismiss={() => setShowNotifications(false)}
          preferences={notificationPreferences}
          onUpdatePreferences={handlePreferenceUpdate}
        />
      </Modal>
    </Portal>
  );
};

const styles = StyleSheet.create({
  profileModal: {
    backgroundColor: '#000',
    margin: 0,
    flex: 1,
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  profileImageContainer: {
    marginBottom: 12,
  },
  profileImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  profileImagePlaceholder: {
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileImageInitial: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
  },
  profileName: {
    fontSize: 24,
    color: '#fff',
    fontWeight: '600',
    marginTop: 12,
  },
  profilePhone: {
    fontSize: 16,
    color: '#999',
    marginTop: 4,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#333',
  },
  actionButton: {
    alignItems: 'center',
  },
  optionsList: {
    paddingVertical: 12,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  optionTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  optionText: {
    color: '#fff',
    fontSize: 16,
  },
  optionSubtext: {
    color: '#999',
    fontSize: 14,
    marginTop: 2,
  },
  mediaSection: {
    padding: 16,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  mediaItem: {
    width: '33.33%',
    aspectRatio: 1,
    padding: 1,
    backgroundColor: '#333',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    padding: 8,
    zIndex: 1,
  },
  actionButtonText: {
    color: '#fff',
    marginTop: 4,
  },
});

export default ProfileModal; 