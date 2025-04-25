import React from 'react';
import { View, StyleSheet } from 'react-native';
import { IconButton } from 'react-native-paper';
import { appColors } from '../../../src/theme';

interface CallControlsProps {
  onEndCall: () => void;
  onToggleMute: () => void;
  onToggleSpeaker: () => void;
  onToggleKeypad: () => void;
  onAddParticipant: () => void;
  isMuted: boolean;
  isSpeakerOn: boolean;
  isKeypadVisible: boolean;
  callStatus: string;
}

export default function CallControls({
  onEndCall,
  onToggleMute,
  onToggleSpeaker,
  onToggleKeypad,
  onAddParticipant,
  isMuted,
  isSpeakerOn,
  isKeypadVisible,
  callStatus,
}: CallControlsProps) {
  const isCallActive =
    callStatus === 'in-progress' || callStatus === 'connecting';

  return (
    <View style={styles.container}>
      <View style={styles.controlsRow}>
        <IconButton
          icon="microphone-off"
          size={30}
          iconColor={isMuted ? appColors.primary : 'gray'}
          style={[styles.controlButton, isMuted && styles.activeButton]}
          onPress={onToggleMute}
          disabled={!isCallActive}
        />

        <IconButton
          icon="dialpad"
          size={30}
          iconColor={isKeypadVisible ? appColors.primary : 'gray'}
          style={[styles.controlButton, isKeypadVisible && styles.activeButton]}
          onPress={onToggleKeypad}
          disabled={!isCallActive}
        />

        <IconButton
          icon="phone-hangup"
          size={36}
          iconColor="white"
          style={styles.endCallButton}
          onPress={onEndCall}
        />

        <IconButton
          icon="volume-high"
          size={30}
          iconColor={isSpeakerOn ? appColors.primary : 'gray'}
          style={[styles.controlButton, isSpeakerOn && styles.activeButton]}
          onPress={onToggleSpeaker}
          disabled={!isCallActive}
        />

        <IconButton
          icon="account-plus"
          size={30}
          iconColor="gray"
          style={styles.controlButton}
          onPress={onAddParticipant}
          disabled={!isCallActive}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 16,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  controlButton: {
    backgroundColor: '#f0f0f0',
  },
  activeButton: {
    backgroundColor: '#e6f7ff',
  },
  endCallButton: {
    backgroundColor: 'red',
  },
});
