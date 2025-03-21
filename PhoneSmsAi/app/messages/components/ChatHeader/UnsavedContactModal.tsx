import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Modal, Portal, Text, Button, IconButton } from 'react-native-paper';
import { router } from 'expo-router';

interface UnsavedContactModalProps {
  visible: boolean;
  onDismiss: () => void;
  phoneNumber: string;
}

const UnsavedContactModal: React.FC<UnsavedContactModalProps> = ({
  visible,
  onDismiss,
  phoneNumber,
}) => {
  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        contentContainerStyle={styles.modal}
      >
        <View style={styles.header}>
          <IconButton 
            icon="arrow-left" 
            size={24}
            onPress={onDismiss}
          />
        </View>

        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <IconButton
              icon="account-question"
              size={48}
              iconColor="#8f0b0b"
            />
          </View>
          
          <Text style={styles.title}>Unknown Contact</Text>
          <Text style={styles.phoneNumber}>{phoneNumber}</Text>
          
          <Text style={styles.description}>
            This phone number is not saved in your contacts.
          </Text>

          <Button
            mode="contained"
            onPress={() => {
              onDismiss();
              router.push({
                pathname: '/clients/new',
                params: { phone: phoneNumber }
              });
            }}
            style={styles.addButton}
            buttonColor="#8f0b0b"
          >
            Add to Contacts
          </Button>
        </View>
      </Modal>
    </Portal>
  );
};

const styles = StyleSheet.create({
  modal: {
    backgroundColor: 'white',
    margin: 20,
    borderRadius: 8,
    padding: 20,
    elevation: 5,
  },
  header: {
    marginBottom: 20,
  },
  content: {
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  phoneNumber: {
    fontSize: 18,
    color: '#666',
    marginBottom: 16,
  },
  description: {
    textAlign: 'center',
    color: '#666',
    marginBottom: 24,
  },
  addButton: {
    width: '100%',
  },
});

export default UnsavedContactModal; 