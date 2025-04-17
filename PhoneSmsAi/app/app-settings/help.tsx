import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Linking } from 'react-native';
import { Text, Button, Surface, List, Divider, Card, Portal, Dialog } from 'react-native-paper';
import { useRouter } from 'expo-router';

// FAQ data
const faqs = [
  {
    question: 'How do I set up my profile?',
    answer: 'Go to Settings > Profile and fill in your personal information. You can also upload a profile picture by tapping on the avatar icon.'
  },
  {
    question: 'How do I manage my subscription?',
    answer: 'Go to Settings > Subscription to view your current plan, upgrade to Pro, or manage your existing subscription. You can also restore purchases from this screen.'
  },
  {
    question: 'How do notifications work?',
    answer: 'You can manage your notification preferences in Settings > Notifications. Make sure to grant notification permissions to receive alerts about new messages and updates.'
  },
  {
    question: 'Is my data secure?',
    answer: 'Yes, we take security very seriously. All communications are encrypted, and you can adjust your privacy settings in Settings > Privacy & Security.'
  },
  {
    question: 'How do I change the app theme?',
    answer: 'Go to Settings > Theme to switch between light, dark, or system default appearance modes.'
  },
  {
    question: 'How do I delete my account?',
    answer: 'To delete your account, go to Settings > Privacy & Security and select the option to delete your account data. This action cannot be undone.'
  }
];

export default function HelpCenterScreen() {
  const router = useRouter();
  const [selectedFaq, setSelectedFaq] = useState<{ question: string, answer: string } | null>(null);
  const [contactDialogVisible, setContactDialogVisible] = useState(false);

  const handleBack = () => {
    router.back();
  };

  const openFaq = (faq: { question: string, answer: string }) => {
    setSelectedFaq(faq);
  };

  const sendEmail = () => {
    Linking.openURL('mailto:support@yourapp.com?subject=Help Request');
    setContactDialogVisible(false);
  };

  return (
    <Surface style={styles.container}>
      <View style={styles.header}>
        <Button 
          icon="arrow-left" 
          mode="text" 
          onPress={handleBack}
          style={styles.backButton}
          textColor="#8F0B0B"
        >
          Back
        </Button>
        <Text variant="headlineMedium" style={styles.title}>Help Center</Text>
        <View style={{width: 50}} />
      </View>
      
      <ScrollView style={styles.scrollContainer}>
        <Card style={styles.supportCard}>
          <Card.Content>
            <Text variant="titleLarge" style={styles.cardTitle}>Need Help?</Text>
            <Text variant="bodyMedium">Get in touch with our support team for personalized assistance.</Text>
          </Card.Content>
          <Card.Actions>
            <Button 
              mode="contained" 
              onPress={() => setContactDialogVisible(true)}
              style={styles.contactButton}
            >
              Contact Support
            </Button>
          </Card.Actions>
        </Card>
        
        <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
        
        <Surface style={styles.faqContainer}>
          {faqs.map((faq, index) => (
            <React.Fragment key={index}>
              {index > 0 && <Divider />}
              <List.Item
                title={faq.question}
                onPress={() => openFaq(faq)}
                right={props => <List.Icon {...props} icon="chevron-right" />}
              />
            </React.Fragment>
          ))}
        </Surface>
        
        <Card style={styles.versionCard}>
          <Card.Content>
            <Text style={styles.versionText}>App Version: 1.0.0</Text>
          </Card.Content>
        </Card>
        
        <Portal>
          <Dialog visible={selectedFaq !== null} onDismiss={() => setSelectedFaq(null)}>
            <Dialog.Title>{selectedFaq?.question}</Dialog.Title>
            <Dialog.Content>
              <Text variant="bodyMedium">{selectedFaq?.answer}</Text>
            </Dialog.Content>
            <Dialog.Actions>
              <Button onPress={() => setSelectedFaq(null)}>Close</Button>
            </Dialog.Actions>
          </Dialog>
          
          <Dialog visible={contactDialogVisible} onDismiss={() => setContactDialogVisible(false)}>
            <Dialog.Title>Contact Support</Dialog.Title>
            <Dialog.Content>
              <Text variant="bodyMedium">Choose how you would like to contact our support team:</Text>
            </Dialog.Content>
            <Dialog.Actions>
              <Button onPress={() => setContactDialogVisible(false)}>Cancel</Button>
              <Button onPress={sendEmail}>Email</Button>
            </Dialog.Actions>
          </Dialog>
        </Portal>
      </ScrollView>
    </Surface>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  title: {
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  backButton: {
    marginLeft: -8,
  },
  scrollContainer: {
    flex: 1,
    padding: 16,
  },
  supportCard: {
    marginBottom: 24,
    elevation: 2,
  },
  cardTitle: {
    marginBottom: 8,
    color: '#333',
  },
  contactButton: {
    backgroundColor: '#8F0B0B',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#333',
  },
  faqContainer: {
    borderRadius: 10,
    marginBottom: 24,
    elevation: 2,
    overflow: 'hidden',
  },
  versionCard: {
    marginTop: 16,
    marginBottom: 32,
    backgroundColor: '#f5f5f5',
  },
  versionText: {
    textAlign: 'center',
    color: '#666',
  },
}); 