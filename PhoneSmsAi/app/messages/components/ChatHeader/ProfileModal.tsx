import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity, StyleSheet, ScrollView, Keyboard } from 'react-native';
import { Modal, Portal, Text, IconButton, Avatar, Button, Switch, Divider } from 'react-native-paper';
import { router } from 'expo-router';
import { ChatTheme, Client } from '../../types';
import NotificationsModal from './NotificationsModal';
import { supabase } from '../../../../lib/supabase';
import ThemeScreen from '../../theme/ThemeView';

interface ProfileModalProps {
  visible: boolean;
  onDismiss: () => void;
  client: Client | null;
  chatTheme: ChatTheme;
  onOpenColorPicker: (colorType: keyof ChatTheme) => void;
  onToggleMute: (clientId: string) => void;
  needsHumanAttention?: boolean;
  onClearHumanAttention?: () => void;
}

const ProfileModal: React.FC<ProfileModalProps> = ({
  visible,
  onDismiss,
  client,
  chatTheme,
  onOpenColorPicker,
  onToggleMute,
  needsHumanAttention = false,
  onClearHumanAttention,
}) => {
  const isMuted = client?.preferences?.muted || false;
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [showTheme, setShowTheme] = useState(false);
  const [notificationPreferences, setNotificationPreferences] = useState({
    muteMessages: isMuted,
    muteCalls: false,
    hidePreview: false,
  });
  const [aiAutoResponseEnabled, setAiAutoResponseEnabled] = useState(
    // Default to true if not set and not needing human attention
    client?.preferences?.aiAutoResponseEnabled !== false && !needsHumanAttention
  );
  const [isClearingHumanAttention, setIsClearingHumanAttention] = useState(false);

  // Dismiss keyboard when modal becomes visible
  useEffect(() => {
    if (visible) {
      Keyboard.dismiss();
    }
  }, [visible]);

  // Update AI status when human attention status changes
  useEffect(() => {
    if (needsHumanAttention) {
      setAiAutoResponseEnabled(false);
    }
  }, [needsHumanAttention]);

  const handlePreferenceUpdate = async (key: string, value: boolean) => {
    setNotificationPreferences(prev => ({
      ...prev,
      [key]: value
    }));
    
    if (key === 'muteMessages') {
      onToggleMute(client?.id || '');
    }
  };

  const toggleAiAutoResponse = async () => {
    if (!client) return;
    
    try {
      const newValue = !aiAutoResponseEnabled;
      
      // Update local state immediately for UI responsiveness
      setAiAutoResponseEnabled(newValue);
      
      console.log(`Setting AI auto-response to ${newValue ? 'enabled' : 'disabled'} for client ${client.id}`);
      
      // Create a preferences object, preserving existing preferences
      const preferences = {
        ...(client?.preferences || {}),
        aiAutoResponseEnabled: newValue
      };
      
      // Update in database with a more specific update
      const { error } = await supabase
        .from('clients')
        .update({ 
          preferences: preferences,
          updated_at: new Date().toISOString() // Force an update timestamp change
        })
        .eq('id', client.id);
        
      if (error) throw error;
      
      console.log(`AI auto-response ${newValue ? 'enabled' : 'disabled'} for client ${client.id}`);
    } catch (error) {
      console.error('Error toggling AI auto-response:', error);
      // Revert UI state if update fails
      setAiAutoResponseEnabled(!aiAutoResponseEnabled);
      
      // Show error to user
      alert('Failed to update AI setting. Please try again.');
    }
  };

  // Handle clearing human attention status
  const handleClearHumanAttention = async () => {
    if (!onClearHumanAttention || isClearingHumanAttention) return;
    
    setIsClearingHumanAttention(true);
    
    try {
      await onClearHumanAttention();
      // Close immediately for responsive UX
      setIsClearingHumanAttention(false);
      onDismiss();
    } catch (error) {
      console.error('Error in ProfileModal clearing human attention:', error);
      setIsClearingHumanAttention(false);
      // Don't close modal on error so user can try again
    }
  };

  // If theme view is active, render it as part of this modal
  if (showTheme && client) {
    return (
      <Portal>
        <Modal
          visible={visible}
          onDismiss={onDismiss}
          contentContainerStyle={styles.profileModal}
        >
          <ThemeScreen 
            clientId={client.id} 
            initialTheme={chatTheme}
            onBack={() => setShowTheme(false)}
            onThemeUpdated={(theme) => {
              // Handle theme update if needed
              setShowTheme(false);
            }}
          />
        </Modal>
      </Portal>
    );
  }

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
            onPress={onDismiss}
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
          
          {/* Human attention indicator badge */}
          {needsHumanAttention && (
            <View style={styles.humanAttentionBadge}>
              <Text style={styles.humanAttentionBadgeText}>
                Needs Human Attention
              </Text>
            </View>
          )}
        </View>

        {/* Human attention action if needed */}
        {needsHumanAttention && (
          <View style={styles.humanAttentionSection}>
            <Text style={styles.humanAttentionText}>
              This conversation currently requires human attention. AI responses are disabled.
            </Text>
            <Button 
              mode="contained" 
              onPress={handleClearHumanAttention}
              style={styles.clearHumanAttentionButton}
              buttonColor={isClearingHumanAttention ? "#27ae60" : "#e74c3c"}
              disabled={isClearingHumanAttention}
              loading={isClearingHumanAttention}
            >
              {isClearingHumanAttention ? "Cleared! ✓" : "Resolve & Re-enable AI"}
            </Button>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => {
              onDismiss();
              if (client?.id) {
                router.push(`/clients/${client.id}`);
              }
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

        {/* Options Section */}
        <View style={styles.optionsSection}>
          <TouchableOpacity 
            style={styles.optionItem}
            onPress={() => setShowTheme(true)}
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

          {/* More options section with toggle */}
          <View>
            <TouchableOpacity 
              style={styles.optionItem}
              onPress={() => setShowMoreOptions(!showMoreOptions)}
            >
              <IconButton 
                icon="dots-horizontal" 
                size={24}
                iconColor="#fff"
              />
              <View style={styles.optionTextContainer}>
                <Text style={styles.optionText}>More options</Text>
                <Text style={styles.optionSubtext}>AI settings, block, report</Text>
              </View>
            </TouchableOpacity>
            
            {/* AI toggle that shows when More options is expanded */}
            {showMoreOptions && (
              <View style={styles.expandedOptionItem}>
                <View style={styles.toggleContainer}>
                  <View>
                    <Text style={styles.toggleText}>AI Auto-Response</Text>
                    <Text style={styles.toggleSubtext}>
                      {needsHumanAttention 
                        ? 'Currently disabled - resolve human attention first' 
                        : 'When enabled, AI will automatically respond to incoming messages'}
                    </Text>
                  </View>
                  <Switch
                    value={aiAutoResponseEnabled}
                    onValueChange={toggleAiAutoResponse}
                    disabled={needsHumanAttention}
                    color="#8f0b0b"
                  />
                </View>
              </View>
            )}
          </View>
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
  humanAttentionBadge: {
    backgroundColor: '#e74c3c',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    marginTop: 12,
  },
  humanAttentionBadgeText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  humanAttentionSection: {
    backgroundColor: 'rgba(231, 76, 60, 0.1)',
    padding: 16,
    borderRadius: 8,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  humanAttentionText: {
    color: '#e74c3c',
    fontSize: 14,
    marginBottom: 12,
    textAlign: 'center',
  },
  clearHumanAttentionButton: {
    marginTop: 8,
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
  optionsSection: {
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
  // New styles for the toggle
  expandedOptionItem: {
    marginLeft: 40,  // Indent to align with text in parent option
    marginBottom: 16,
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingRight: 16,
  },
  toggleText: {
    color: '#fff',
    fontSize: 16,
  },
  toggleSubtext: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    maxWidth: '90%',
  },
});

export default ProfileModal; 