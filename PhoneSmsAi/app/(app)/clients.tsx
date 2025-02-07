import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, FAB, List, Searchbar } from 'react-native-paper';

export default function ClientsScreen() {
  const [searchQuery, setSearchQuery] = React.useState('');

  // Placeholder data
  const clients = [
    {
      id: 1,
      name: 'John Doe',
      phone: '+1234567890',
      lastContact: '2 days ago',
    },
    {
      id: 2,
      name: 'Jane Smith',
      phone: '+1987654321',
      lastContact: '1 week ago',
    },
  ];

  return (
    <View style={styles.container}>
      <Searchbar
        placeholder="Search clients"
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={styles.searchBar}
      />

      <ScrollView style={styles.list}>
        {clients.map((client) => (
          <List.Item
            key={client.id}
            title={client.name}
            description={`Last contact: ${client.lastContact}`}
            left={(props) => <List.Icon {...props} icon="account" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
          />
        ))}
      </ScrollView>

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => {
          /* TODO: Navigate to add client */
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  searchBar: {
    margin: 16,
  },
  list: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});
