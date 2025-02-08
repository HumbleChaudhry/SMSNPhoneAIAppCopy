import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, FAB, List, Chip, useTheme } from 'react-native-paper';
import { useRouter } from 'expo-router';

export default function MessagesScreen() {
  const theme = useTheme();
  const router = useRouter();

  // Placeholder data
  const messages = [
    {
      id: 1,
      client: 'John Doe',
      message: 'Thanks for the great service!',
      time: '2 hours ago',
      type: 'received',
    },
    {
      id: 2,
      client: 'Jane Smith',
      message: 'Your appointment is scheduled for tomorrow at 2 PM',
      time: '1 day ago',
      type: 'sent',
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.filters}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Chip selected onPress={() => {}} style={styles.filterChip}>
            All Messages
          </Chip>
          <Chip onPress={() => {}} style={styles.filterChip}>
            Sent
          </Chip>
          <Chip onPress={() => {}} style={styles.filterChip}>
            Received
          </Chip>
          <Chip onPress={() => {}} style={styles.filterChip}>
            Scheduled
          </Chip>
        </ScrollView>
      </View>

      <ScrollView style={styles.list}>
        {messages.map((message) => (
          <List.Item
            key={message.id}
            title={message.client}
            description={message.message}
            left={(props) => (
              <List.Icon
                {...props}
                icon={
                  message.type === 'received'
                    ? 'message-reply-outline'
                    : 'message-arrow-right-outline'
                }
                color={
                  message.type === 'received' ? theme.colors.primary : undefined
                }
              />
            )}
            right={() => <Text style={styles.time}>{message.time}</Text>}
          />
        ))}
      </ScrollView>

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => router.push('/(app)/messages/compose')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  filters: {
    padding: 16,
    backgroundColor: 'white',
  },
  filterChip: {
    marginRight: 8,
  },
  list: {
    flex: 1,
  },
  time: {
    fontSize: 12,
    opacity: 0.6,
    alignSelf: 'center',
    marginRight: 8,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});
