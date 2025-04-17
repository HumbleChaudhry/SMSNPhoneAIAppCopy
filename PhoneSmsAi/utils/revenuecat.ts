import Purchases, { PurchasesPackage, CustomerInfo } from 'react-native-purchases';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const ENTITLEMENT_ID = Constants.expoConfig?.extra?.REVENUECAT_ENTITLEMENT_ID || 'pro';
const PRO_PRODUCT_ID = Constants.expoConfig?.extra?.REVENUECAT_PRO_PRODUCT_ID || 'pro_monthly';

export const initializeRevenueCat = async () => {
  try {
    const apiKey = Platform.OS === 'ios'
      ? Constants.expoConfig?.extra?.REVENUECAT_IOS_API_KEY
      : Constants.expoConfig?.extra?.REVENUECAT_ANDROID_API_KEY;
    
    if (!apiKey) {
      console.error('RevenueCat API key not found');
      return;
    }

    await Purchases.configure({ apiKey });
    console.log('RevenueCat initialized successfully');
  } catch (error) {
    console.error('Failed to initialize RevenueCat:', error);
  }
};

export const getSubscriptionStatus = async () => {
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    return {
      isSubscribed: customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined,
      customerInfo
    };
  } catch (error) {
    console.error('Error getting subscription status:', error);
    return { isSubscribed: false, customerInfo: null };
  }
};

export const getSubscriptionOptions = async () => {
  try {
    const offerings = await Purchases.getOfferings();
    return offerings.current?.availablePackages || [];
  } catch (error) {
    console.error('Error getting subscription options:', error);
    return [];
  }
};

export const purchaseSubscription = async (packageToPurchase: PurchasesPackage) => {
  try {
    const { customerInfo } = await Purchases.purchasePackage(packageToPurchase);
    return {
      isSubscribed: customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined,
      customerInfo
    };
  } catch (error: unknown) {
    if (error instanceof Error && 'userCancelled' in error && error.userCancelled) {
      console.log('User cancelled purchase');
    } else {
      console.error('Error purchasing subscription:', error);
    }
    return { isSubscribed: false, error };
  }
};

export const restorePurchases = async () => {
  try {
    const customerInfo = await Purchases.restorePurchases();
    return {
      isSubscribed: customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined,
      customerInfo
    };
  } catch (error) {
    console.error('Error restoring purchases:', error);
    return { isSubscribed: false, error };
  }
};

export const identifyUser = async (userId: string) => {
  try {
    await Purchases.logIn(userId);
    console.log('User identified with RevenueCat');
  } catch (error) {
    console.error('Error identifying user with RevenueCat:', error);
  }
};

export const logOutUser = async () => {
  try {
    await Purchases.logOut();
    console.log('User logged out from RevenueCat');
  } catch (error) {
    console.error('Error logging out user from RevenueCat:', error);
  }
}; 