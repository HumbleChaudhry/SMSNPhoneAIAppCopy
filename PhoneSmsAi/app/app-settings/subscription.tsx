import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Linking, Platform, Alert } from 'react-native';
import { Surface, Text, Button, List, Divider, Card, Chip, IconButton, ActivityIndicator, Portal, Dialog } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import * as Purchases from 'react-native-purchases';
import { 
  initializeRevenueCat, 
  getSubscriptionStatus, 
  getSubscriptionOptions,
  purchaseSubscription,
  restorePurchases as restorePurchasesUtil
} from '../../utils/revenuecat';
import { ThemeProvider, useTheme } from '../../contexts/ThemeContext';

// Fallback component that provides a ThemeProvider if not already in context
function SubscriptionScreenWithTheme() {
  // Try to use the existing theme context
  let themeContext;
  try {
    themeContext = useTheme();
  } catch (error) {
    // Theme context not available, we'll handle it with our wrapper
    themeContext = null;
  }

  // If ThemeContext is available, use it directly
  if (themeContext) {
    return <SubscriptionScreen />;
  }

  // Otherwise, wrap with the ThemeProvider
  return (
    <ThemeProvider>
      <SubscriptionScreen />
    </ThemeProvider>
  );
}

// Define subscription plan types
interface Plan {
  id: string;
  name: string;
  price: number;
  interval: 'month' | 'year';
  features: string[];
  mostPopular?: boolean;
  revenuecat?: {
    productId: string;
    offeringId: string;
  };
}

// Subscription status from database
interface Subscription {
  id: string;
  is_active: boolean;
  product_identifier: string;
  expiration_date: string;
}

function SubscriptionScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [revenueCatInfo, setRevenueCatInfo] = useState<Purchases.CustomerInfo | null>(null);
  const [packages, setPackages] = useState<any[]>([]);
  const [entitlements, setEntitlements] = useState<{[key: string]: boolean}>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [cancelDialogVisible, setCancelDialogVisible] = useState(false);

  // Define available plans
  const plans: Plan[] = [
    {
      id: 'free',
      name: 'Free',
      price: 0,
      interval: 'month',
      features: [
        'Basic messaging',
        'Limited AI responses',
        'Standard support'
      ]
    },
    {
      id: 'pro',
      name: 'Pro',
      price: 5,
      interval: 'month',
      features: [
        'Unlimited messaging',
        'Advanced AI capabilities',
        'Priority support',
        'Custom company knowledge base',
        'Additional team members'
      ],
      mostPopular: true,
      revenuecat: {
        productId: 'pro_monthly',
        offeringId: 'default'
      }
    }
  ];

  useEffect(() => {
    setupRevenueCat();
    fetchSubscriptionStatus();
  }, []);

  const setupRevenueCat = async () => {
    try {
      if (!user) return;

      // Initialize RevenueCat with your API key
      await initializeRevenueCat();
      
      // Get available subscription packages
      const availablePackages = await getSubscriptionOptions();
      setPackages(availablePackages);
      
      // Get customer subscription info
      const { isSubscribed, customerInfo } = await getSubscriptionStatus();
      if (customerInfo) {
        setRevenueCatInfo(customerInfo);
        setEntitlements({
          pro: isSubscribed
        });
      }
      
    } catch (error: any) {
      console.error('RevenueCat initialization error:', error);
    }
  };

  const fetchSubscriptionStatus = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // First try to get the customer info from RevenueCat
      try {
        const { isSubscribed, customerInfo } = await getSubscriptionStatus();
        if (customerInfo) {
          setRevenueCatInfo(customerInfo);
          setEntitlements({
            pro: isSubscribed
          });
        }
      } catch (rcError) {
        console.error('RevenueCat error:', rcError);
      }
      
      // Then check our database for subscription status
      const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .single();
      
      if (error && error.code !== 'PGRST116') {
        if (error.code === '42P01') {
          console.log('Subscriptions table does not exist yet. Defaulting to free plan.');
        } else {
          console.error('Error fetching subscription:', error);
        }
      } else if (data) {
        setSubscription(data);
      }
      
    } catch (error: any) {
      console.error('Error fetching subscription status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async () => {
    if (!user) return;
    
    setProcessingPayment(true);
    setErrorMessage(null);
    
    try {
      // Find the pro monthly package
      const proPackage = packages.find(p => p.product.identifier === 'pro_monthly');
      
      if (!proPackage) {
        throw new Error('Pro subscription package not found');
      }
      
      // Purchase the package using our utility
      const { isSubscribed, customerInfo, error } = await purchaseSubscription(proPackage);
      
      if (error) {
        // Handle user cancellation separately
        if (error instanceof Error && 'userCancelled' in error && (error as any).userCancelled) {
          console.log('User cancelled the purchase');
          setProcessingPayment(false);
          return;
        }
        
        throw error;
      }
      
      // Check if the purchase was successful
      if (isSubscribed && customerInfo) {
        setEntitlements({ pro: true });
        
        // Update the database with subscription info
        const productId = proPackage.product.identifier;
        const purchaseDate = customerInfo.allPurchaseDates[productId];
        const expirationDate = customerInfo.allExpirationDates[productId];
        
        // Save to our database
        const { error: dbError } = await supabase
          .from('subscriptions')
          .upsert({
            user_id: user.id,
            app_user_id: customerInfo.originalAppUserId,
            original_app_user_id: customerInfo.originalAppUserId,
            entitlement_identifier: 'pro',
            product_identifier: productId,
            is_active: true,
            store: Platform.OS === 'ios' ? 'app_store' : 'play_store',
            purchase_date: purchaseDate ? new Date(Number(purchaseDate) * 1000).toISOString() : new Date().toISOString(),
            expiration_date: expirationDate ? new Date(Number(expirationDate) * 1000).toISOString() : null,
          });
        
        if (dbError) {
          console.error('Error saving subscription to database:', dbError);
        }
        
        setSuccessMessage('You have successfully subscribed to the Pro plan!');
        setRevenueCatInfo(customerInfo);
      } else {
        throw new Error('Subscription purchase failed');
      }
    } catch (error: any) {
      console.error('Purchase error:', error);
      setErrorMessage(error.message || 'Failed to process payment. Please try again.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleManageSubscription = async () => {
    if (!user) return;
    
    try {
      // Open platform-specific subscription management page
      const url = Platform.OS === 'ios' 
        ? 'https://apps.apple.com/account/subscriptions'
        : 'https://play.google.com/store/account/subscriptions';
      
      // Check if URL can be opened
      const canOpen = await Linking.canOpenURL(url);
      
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        Alert.alert(
          'Cannot Open Settings',
          'Please manage your subscription in the App Store or Google Play Store app.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error opening subscription management page:', error);
      setErrorMessage('Failed to open subscription management page');
    }
  };

  const restorePurchases = async () => {
    if (!user) return;
    
    setProcessingPayment(true);
    setErrorMessage(null);
    
    try {
      const { isSubscribed, customerInfo, error } = await restorePurchasesUtil();
      
      if (error) {
        throw error;
      }
      
      if (isSubscribed && customerInfo) {
        setEntitlements({
          pro: true,
        });
        setSuccessMessage('Your Pro subscription has been restored!');
        setRevenueCatInfo(customerInfo);
        
        // Update database with restored subscription
        await fetchSubscriptionStatus();
      } else {
        setErrorMessage('No active subscriptions found to restore');
      }
    } catch (error: any) {
      console.error('Error restoring purchases:', error);
      setErrorMessage(error.message || 'Failed to restore purchases. Please try again.');
    } finally {
      setProcessingPayment(false);
    }
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  // Get current plan details
  const getCurrentPlan = () => {
    const isPro = entitlements.pro || (subscription && subscription.is_active);
    return isPro ? plans[1] : plans[0]; // Pro or Free plan
  };

  const currentPlan = getCurrentPlan();

  return (
    <Surface style={styles.container}>
      <View style={styles.header}>
        <Button 
          icon="arrow-left" 
          mode="text" 
          onPress={() => router.back()}
          style={styles.backButton}
          textColor="#8F0B0B"
        >
          Back
        </Button>
        <Text variant="headlineMedium" style={styles.title}>Subscription</Text>
        <View style={{width: 50}} />
      </View>

      <ScrollView style={styles.scrollContainer}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#8F0B0B" />
            <Text style={styles.loadingText}>Loading subscription details...</Text>
          </View>
        ) : (
          <>
            {errorMessage && (
              <Card style={styles.errorCard}>
                <Card.Content>
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </Card.Content>
              </Card>
            )}
            
            {successMessage && (
              <Card style={styles.successCard}>
                <Card.Content>
                  <Text style={styles.successText}>{successMessage}</Text>
                </Card.Content>
              </Card>
            )}
            
            <Card style={styles.currentPlanCard}>
              <Card.Content>
                <Text variant="titleLarge" style={styles.currentPlanTitle}>Current Plan</Text>
                <View style={styles.planHeaderRow}>
                  <Text variant="headlineSmall" style={styles.planName}>{currentPlan.name}</Text>
                  {currentPlan.mostPopular && (
                    <Chip 
                      mode="outlined" 
                      style={styles.popularChip}
                      textStyle={styles.popularChipText}
                    >
                      Most Popular
                    </Chip>
                  )}
                </View>
                
                <Text variant="titleLarge" style={styles.planPrice}>
                  ${currentPlan.price}{' '}
                  <Text style={styles.intervalText}>
                    {currentPlan.price > 0 ? `/ ${currentPlan.interval}` : ''}
                  </Text>
                </Text>
                
                {subscription && (
                  <View style={styles.subscriptionInfo}>
                    <Text>Status: <Text style={styles.statusText}>{subscription.is_active ? 'Active' : 'Inactive'}</Text></Text>
                    {subscription.expiration_date && (
                      <>
                        <Text>Your subscription renews on:</Text>
                        <Text style={styles.dateText}>
                          {formatDate(subscription.expiration_date)}
                        </Text>
                      </>
                    )}
                  </View>
                )}
                
                <Divider style={styles.divider} />
                
                <Text variant="titleMedium" style={styles.featuresTitle}>Included Features</Text>
                {currentPlan.features.map((feature, index) => (
                  <View key={index} style={styles.featureRow}>
                    <IconButton icon="check" size={20} iconColor="#8F0B0B" style={styles.checkIcon} />
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </Card.Content>
              
              <Card.Actions style={styles.cardActions}>
                {currentPlan.id === 'free' ? (
                  <>
                    <Button 
                      mode="contained" 
                      onPress={handleUpgrade}
                      style={styles.upgradeButton}
                      loading={processingPayment}
                      disabled={processingPayment}
                    >
                      Upgrade to Pro
                    </Button>
                    <Button
                      mode="outlined"
                      onPress={restorePurchases}
                      style={styles.restoreButton}
                      disabled={processingPayment}
                    >
                      Restore
                    </Button>
                  </>
                ) : (
                  <Button 
                    mode="contained" 
                    onPress={handleManageSubscription}
                    style={styles.manageButton}
                  >
                    Manage Subscription
                  </Button>
                )}
              </Card.Actions>
            </Card>
            
            {currentPlan.id === 'free' && (
              <Card style={styles.proCard}>
                <Card.Content>
                  <Text variant="titleLarge" style={styles.proTitle}>Pro Plan Benefits</Text>
                  <Text style={styles.proDescription}>Unlock all features with our Pro plan!</Text>
                  
                  {plans[1].features.map((feature, index) => (
                    <View key={index} style={styles.featureRow}>
                      <IconButton icon="check" size={20} iconColor="#8F0B0B" style={styles.checkIcon} />
                      <Text style={styles.featureText}>{feature}</Text>
                    </View>
                  ))}
                </Card.Content>
              </Card>
            )}
            
            <View style={styles.disclaimerContainer}>
              <Text style={styles.disclaimerText}>
                Subscription will automatically renew unless canceled at least 24 hours prior to the end of the current period. You can manage your subscriptions in your App Store or Google Play account settings.
              </Text>
            </View>
          </>
        )}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorCard: {
    backgroundColor: '#FFEDED',
    marginBottom: 16,
  },
  errorText: {
    color: '#D32F2F',
  },
  successCard: {
    backgroundColor: '#E8F5E9',
    marginBottom: 16,
  },
  successText: {
    color: '#388E3C',
  },
  currentPlanCard: {
    marginBottom: 16,
    borderRadius: 8,
    overflow: 'hidden',
    elevation: 2,
  },
  currentPlanTitle: {
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  planHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  planName: {
    fontWeight: 'bold',
    color: '#8F0B0B',
    marginRight: 8,
  },
  popularChip: {
    backgroundColor: 'transparent',
    borderColor: '#8F0B0B',
  },
  popularChipText: {
    color: '#8F0B0B',
    fontSize: 12,
  },
  planPrice: {
    fontWeight: 'bold',
    marginBottom: 16,
  },
  intervalText: {
    fontSize: 14,
    color: '#666',
  },
  subscriptionInfo: {
    backgroundColor: '#F5F5F5',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  statusText: {
    textTransform: 'capitalize',
    fontWeight: 'bold',
    color: '#388E3C',
  },
  dateText: {
    fontWeight: 'bold',
  },
  divider: {
    marginVertical: 16,
  },
  featuresTitle: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  checkIcon: {
    margin: 0,
    marginRight: 4,
  },
  featureText: {
    flex: 1,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  upgradeButton: {
    backgroundColor: '#8F0B0B',
    flex: 1,
    marginRight: 8,
  },
  restoreButton: {
    borderColor: '#8F0B0B',
  },
  manageButton: {
    flex: 1,
    backgroundColor: '#8F0B0B',
  },
  proCard: {
    marginBottom: 16,
    borderRadius: 8,
    overflow: 'hidden',
    borderColor: '#8F0B0B',
    borderWidth: 1,
  },
  proTitle: {
    fontWeight: 'bold',
    color: '#8F0B0B',
    marginBottom: 8,
  },
  proDescription: {
    marginBottom: 16,
  },
  disclaimerContainer: {
    marginBottom: 32,
    padding: 8,
  },
  disclaimerText: {
    color: '#666',
    fontSize: 12,
    textAlign: 'center',
  },
});

// Export the wrapped component
export default SubscriptionScreenWithTheme; 