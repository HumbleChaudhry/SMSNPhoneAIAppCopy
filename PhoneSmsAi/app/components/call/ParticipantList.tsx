import React from 'react';
import { View, StyleSheet, FlatList, Text } from 'react-native';
import { Avatar, Divider, IconButton } from 'react-native-paper';
import { CallParticipant } from '../../../src/stores/CallStore';
import { appColors } from '../../../src/theme';

interface ParticipantListProps {
  participants: CallParticipant[];
  primaryNumber: string;
}

export default function ParticipantList({
  participants,
  primaryNumber,
}: ParticipantListProps) {
  // Add primary caller to participants if not already there
  const allParticipants = [...participants];

  // Check if primary number is in the list
  const hasPrimary = participants.some((p) => p.sid.includes(primaryNumber));

  if (!hasPrimary) {
    allParticipants.unshift({
      sid: primaryNumber,
      status: 'in-progress',
      muted: false,
      hold: false,
      dateCreated: new Date().toISOString(),
      label: primaryNumber,
    });
  }

  const getInitials = (phoneNumber: string): string => {
    // Just return the last two digits of the phone number
    const digits = phoneNumber.replace(/\D/g, '');
    return digits.substring(digits.length - 2);
  };

  const getAvatarColor = (phoneNumber: string): string => {
    // Generate a consistent color based on the phone number
    const digits = phoneNumber.replace(/\D/g, '');
    const sum = digits
      .split('')
      .reduce((acc, digit) => acc + parseInt(digit, 10), 0);

    // Use a set of predefined colors
    const colors = [
      '#4285F4', // Google Blue
      '#EA4335', // Google Red
      '#FBBC05', // Google Yellow
      '#34A853', // Google Green
      '#8F0B0B', // App Primary
      '#3D5AFE', // Indigo
      '#00BFA5', // Teal
      '#FF6D00', // Orange
      '#6200EA', // Deep Purple
      '#2962FF', // Deep Blue
    ];

    return colors[sum % colors.length];
  };

  const renderItem = ({ item }: { item: CallParticipant }) => {
    const isOnHold = item.hold;
    const isMuted = item.muted;

    return (
      <View style={styles.participantItem}>
        <Avatar.Text
          size={40}
          label={getInitials(item.label || item.sid)}
          style={[styles.avatar, { backgroundColor: getAvatarColor(item.sid) }]}
        />

        <View style={styles.participantInfo}>
          <Text style={styles.participantName}>{item.label || item.sid}</Text>
          <Text style={styles.participantStatus}>
            {isOnHold ? 'On Hold' : isMuted ? 'Muted' : 'Connected'}
          </Text>
        </View>

        <View style={styles.participantActions}>
          {isOnHold ? (
            <IconButton
              icon="play-circle-outline"
              size={24}
              iconColor={appColors.primary}
            />
          ) : (
            <IconButton
              icon="pause-circle-outline"
              size={24}
              iconColor="#555"
            />
          )}

          <IconButton
            icon={isMuted ? 'microphone-off' : 'microphone'}
            size={24}
            iconColor={isMuted ? appColors.error : '#555'}
          />
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Participants ({allParticipants.length})</Text>

      <FlatList
        data={allParticipants}
        renderItem={renderItem}
        keyExtractor={(item) => item.sid}
        ItemSeparatorComponent={() => <Divider style={styles.divider} />}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  listContent: {
    paddingBottom: 16,
  },
  participantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  avatar: {
    marginRight: 12,
  },
  participantInfo: {
    flex: 1,
  },
  participantName: {
    fontSize: 16,
    fontWeight: '500',
  },
  participantStatus: {
    fontSize: 12,
    color: '#666',
  },
  participantActions: {
    flexDirection: 'row',
  },
  divider: {
    marginVertical: 4,
  },
});
