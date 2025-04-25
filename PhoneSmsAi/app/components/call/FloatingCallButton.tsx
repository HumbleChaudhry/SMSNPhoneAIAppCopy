import React, { useState, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { FAB, Portal, Modal } from 'react-native-paper';
import { useCallStore } from '../../../src/stores/CallStore';
import CallScreen from './CallScreen';
import { appColors } from '../../../src/theme';
import { supabase } from '../../../lib/supabase';

interface FloatingCallButtonProps {
  phoneNumber: string;
  companyId?: string;
  contactId?: string;
  contactName?: string;
  contactAvatarUrl?: string;
}

export default function FloatingCallButton({
  phoneNumber,
  companyId,
  contactId,
  contactName,
  contactAvatarUrl,
}: FloatingCallButtonProps) {
  const [callModalVisible, setCallModalVisible] = useState(false);
  const { isCallActive, makeCall } = useCallStore();
  const [contact, setContact] = useState<any>(null);

  // If contactId is provided but not name or avatar, fetch contact details
  useEffect(() => {
    if (contactId && (!contactName || !contactAvatarUrl)) {
      fetchContactDetails();
    } else if (contactName) {
      // Use the provided contact details
      setContact({
        id: contactId,
        name: contactName,
        avatar_url: contactAvatarUrl,
        phone: phoneNumber,
      });
    }
  }, [contactId, contactName, contactAvatarUrl]);

  const fetchContactDetails = async () => {
    if (!contactId) return;

    try {
      const { data, error } = await supabase
        .from('contacts')
        .select('id, name, avatar_url, phone')
        .eq('id', contactId)
        .single();

      if (data && !error) {
        setContact(data);
      }
    } catch (error) {
      console.error('Error fetching contact details:', error);
    }
  };

  const handleCallPress = async () => {
    // Make sure phone number is valid
    if (!phoneNumber) return;

    // Strip any non-digit characters
    const cleanNumber = phoneNumber.replace(/\D/g, '');
    if (cleanNumber.length < 10) return;

    // Format for US numbers
    const formattedNumber =
      cleanNumber.length === 10 ? `+1${cleanNumber}` : `+${cleanNumber}`;

    // Initiate call
    const success = await makeCall(formattedNumber, undefined, companyId);

    if (success) {
      setCallModalVisible(true);
    }
  };

  const handleDismissCallModal = () => {
    // Only hide the modal, don't end the call
    setCallModalVisible(false);
  };

  return (
    <>
      <FAB
        icon="phone"
        style={styles.fab}
        onPress={handleCallPress}
        color="white"
      />

      <CallScreen
        visible={callModalVisible || isCallActive}
        onDismiss={handleDismissCallModal}
        fromNumber={phoneNumber}
        contact={contact}
      />
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: appColors.primary,
  },
});
