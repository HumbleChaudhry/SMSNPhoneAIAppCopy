import React from 'react';
import { Stack } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { useClientStore } from '../../../src/stores/ClientStore';

export default function MessagesLayout() {
  const { clients } = useClientStore();

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: '#007AFF',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'Messages',
        }}
      />
      <Stack.Screen
        name="[id]"
        options={({ route }) => {
          const client = clients.find(c => c.id === route.params?.id);
          return {
            header: ({ navigation, route, options }) => (
              <View style={styles.header}>
                <Text style={styles.headerTitle}>{client?.name || 'Chat'}</Text>
                <Text style={styles.headerSubtitle}>{client?.phone || ''}</Text>
              </View>
            ),
            headerStyle: {
              backgroundColor: '#007AFF',
            },
          };
        }}
      />
      <Stack.Screen
        name="theme/[id]"
        options={{
          title: 'Chat Theme',
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="compose"
        options={{
          title: 'New Message',
          presentation: 'modal',
        }}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#007AFF',
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.3)',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 15,
    marginTop: 2,
  },
});
