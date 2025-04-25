import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Text,
  Platform,
  SafeAreaView,
  Image,
} from 'react-native';
import {
  Modal,
  Portal,
  Button,
  Card,
  IconButton,
  Avatar,
} from 'react-native-paper';
import { useCallStore } from '../../../src/stores/CallStore';
import Keypad from './Keypad';
import CallControls from './CallControls';
import ParticipantList from './ParticipantList';
import { appColors } from '../../../src/theme';
import { supabase } from '../../../lib/supabase';
import { LinearGradient } from 'expo-linear-gradient';

interface CallScreenProps {
  visible: boolean;
  onDismiss: () => void;
  fromNumber: string;
  contact?: {
    id?: string;
    name?: string;
    avatar_url?: string;
    phone?: string;
  };
}

export default function CallScreen({
  visible,
  onDismiss,
  fromNumber,
  contact,
}: CallScreenProps) {
  const [showKeypad, setShowKeypad] = useState<boolean>(false);
  const [showParticipants, setShowParticipants] = useState<boolean>(false);
  const [avatarError, setAvatarError] = useState<boolean>(false);

  const callState = useCallStore();
  const {
    isCallActive,
    callStatus,
    callDuration,
    isMuted,
    isSpeakerOn,
    participants,
    toNumber,
    endCurrentCall,
    toggleMute,
    toggleSpeaker,
    refreshCallStatus,
  } = callState;

  // Format the call duration from seconds to MM:SS
  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}`;
  };

  // Format the phone number for display
  const formatPhoneNumber = (number: string): string => {
    if (!number) return '';
    // Remove any non-digit characters
    const cleaned = number.replace(/\D/g, '');

    // Check if it's a US number (10 digits)
    if (cleaned.length === 10) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(
        6
      )}`;
    }
    // Check if it's a US number with country code (11 digits starting with 1)
    else if (cleaned.length === 11 && cleaned.startsWith('1')) {
      return `+1 (${cleaned.slice(1, 4)}) ${cleaned.slice(
        4,
        7
      )}-${cleaned.slice(7)}`;
    }
    // Otherwise just return the original format
    return number;
  };

  // Handle digit press on keypad
  const handleDigitPress = (digit: string) => {
    console.log('Digit pressed:', digit);
    // Implementation for DTMF tones would go here
  };

  // Render keypad section if showKeypad is true
  const renderKeypad = () => {
    if (!showKeypad) return null;

    return (
      <View style={styles.keypadContainer}>
        <Keypad onDigitPress={handleDigitPress} />
      </View>
    );
  };

  // Render participants list if showParticipants is true
  const renderParticipants = () => {
    if (!showParticipants) return null;

    return (
      <View style={styles.participantsContainer}>
        <ParticipantList
          participants={participants}
          primaryNumber={fromNumber}
        />
      </View>
    );
  };

  // Handle call end
  const handleEndCall = async () => {
    await endCurrentCall();
    onDismiss();
  };

  // Handle back button press
  const handleBackPress = () => {
    if (showKeypad) {
      setShowKeypad(false);
    } else if (showParticipants) {
      setShowParticipants(false);
    } else {
      // Minimize call screen
      onDismiss();
    }
  };

  // Add participant to call (would be implemented with conference call functionality)
  const handleAddParticipant = () => {
    setShowParticipants(true);
    // Future implementation for adding participants
  };

  // Get the contact's initial letters for avatar fallback
  const getInitials = () => {
    if (contact?.name) {
      const nameParts = contact.name.split(' ');
      if (nameParts.length >= 2) {
        return `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase();
      }
      return contact.name.substring(0, 2).toUpperCase();
    }
    return toNumber ? toNumber.slice(-2) : '??';
  };

  // Get contact display name
  const getDisplayName = () => {
    if (contact?.name) {
      return contact.name;
    }
    return formatPhoneNumber(toNumber);
  };

  return (
    <Portal>
      <Modal
        visible={visible && isCallActive}
        onDismiss={onDismiss}
        contentContainerStyle={styles.modalContainer}
        dismissable={false}
      >
        <SafeAreaView style={styles.safeArea}>
          <LinearGradient
            colors={['#8f0b0b', '#600808', '#400505']}
            style={styles.gradientBackground}
          >
            <View style={styles.header}>
              <IconButton
                icon="chevron-down"
                size={24}
                onPress={handleBackPress}
                style={styles.backButton}
                iconColor="#ffffff"
              />
              <Text style={styles.headerText}>
                {showKeypad
                  ? 'Keypad'
                  : showParticipants
                  ? 'Participants'
                  : 'In Call'}
              </Text>
              <View style={styles.spacer} />
            </View>

            {!showKeypad && !showParticipants && (
              <View style={styles.activeCallContainer}>
                {contact?.avatar_url &&
                typeof contact.avatar_url === 'string' &&
                contact.avatar_url.length > 0 &&
                !avatarError ? (
                  <Image
                    source={{ uri: contact.avatar_url }}
                    style={styles.profileImage}
                    onError={() => setAvatarError(true)}
                  />
                ) : (
                  <View style={styles.callAvatar}>
                    <Text style={styles.callAvatarText}>{getInitials()}</Text>
                  </View>
                )}

                <View style={styles.callInfoContainer}>
                  <Text style={styles.callerName}>{getDisplayName()}</Text>
                  <Text style={styles.phoneNumber}>
                    {formatPhoneNumber(toNumber)}
                  </Text>
                  <Text style={styles.callStatusText}>
                    {callStatus === 'in-progress'
                      ? formatDuration(callDuration)
                      : callStatus}
                  </Text>
                </View>
              </View>
            )}

            {renderKeypad()}
            {renderParticipants()}

            <View style={styles.controlsContainer}>
              <CallControls
                onEndCall={handleEndCall}
                onToggleMute={() => toggleMute()}
                onToggleSpeaker={() => toggleSpeaker()}
                onToggleKeypad={() => {
                  setShowKeypad(!showKeypad);
                  setShowParticipants(false);
                }}
                onAddParticipant={handleAddParticipant}
                isMuted={isMuted}
                isSpeakerOn={isSpeakerOn}
                isKeypadVisible={showKeypad}
                callStatus={callStatus}
              />
            </View>
          </LinearGradient>
        </SafeAreaView>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    margin: 0,
  },
  safeArea: {
    flex: 1,
  },
  gradientBackground: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 16,
  },
  backButton: {
    marginRight: 8,
  },
  headerText: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
    color: '#ffffff',
  },
  spacer: {
    width: 40, // Same width as back button
  },
  callInfoContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  callerName: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#ffffff',
    textAlign: 'center',
  },
  phoneNumber: {
    fontSize: 16,
    color: '#f0f0f0',
    marginBottom: 8,
  },
  callStatusText: {
    fontSize: 16,
    color: '#f0f0f0',
    fontWeight: '500',
  },
  activeCallContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  callAvatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  callAvatarText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 24,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  controlsContainer: {
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
  },
  keypadContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 16,
    margin: 16,
    padding: 16,
  },
  participantsContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 16,
    margin: 16,
    padding: 16,
  },
});
