import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Modal, Portal, Text, Switch } from 'react-native-paper';

interface NotificationsModalProps {
  visible: boolean;
  onDismiss: () => void;
  preferences: {
    muteMessages: boolean;
    muteCalls: boolean;
    hidePreview: boolean;
  };
  onUpdatePreferences: (key: string, value: boolean) => void;
}

const NotificationsModal: React.FC<NotificationsModalProps> = ({
  visible,
  onDismiss,
  preferences,
  onUpdatePreferences,
}) => {
  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        contentContainerStyle={styles.modal}
      >
        <Text style={styles.title}>Notifications</Text>
        
        <View style={styles.optionContainer}>
          <View style={styles.option}>
            <Text style={styles.optionText}>Mute messages</Text>
            <Switch
              value={preferences.muteMessages}
              onValueChange={(value) => onUpdatePreferences('muteMessages', value)}
            />
          </View>

          <View style={styles.option}>
            <Text style={styles.optionText}>Mute calls</Text>
            <Switch
              value={preferences.muteCalls}
              onValueChange={(value) => onUpdatePreferences('muteCalls', value)}
            />
          </View>

          <View style={styles.option}>
            <View>
              <Text style={styles.optionText}>Hide message previews</Text>
              <Text style={styles.optionSubtext}>
                Don't show previews in push notifications.
              </Text>
            </View>
            <Switch
              value={preferences.hidePreview}
              onValueChange={(value) => onUpdatePreferences('hidePreview', value)}
            />
          </View>
        </View>
      </Modal>
    </Portal>
  );
};

const styles = StyleSheet.create({
  modal: {
    backgroundColor: '#1a1a1a',
    margin: 20,
    borderRadius: 12,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 20,
  },
  optionContainer: {
    gap: 24,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionText: {
    color: '#fff',
    fontSize: 16,
  },
  optionSubtext: {
    color: '#666',
    fontSize: 14,
    marginTop: 4,
  },
});

export default NotificationsModal; 