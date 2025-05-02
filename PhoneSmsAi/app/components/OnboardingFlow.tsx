import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert,
} from 'react-native';
import {
  Text,
  Button,
  TextInput,
  ActivityIndicator,
  Chip,
  useTheme,
  List,
  Surface,
} from 'react-native-paper';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { purchaseTwilioNumber, getAvailableTwilioNumbers } from '../../src/services/twilio.service';
import { useCompanyStore, Company } from '../../src/stores/CompanyStore';
import { useAuth } from '../../contexts/AuthContext';
import { CountryPicker } from 'react-native-country-codes-picker';
import type { CountryItem } from 'react-native-country-codes-picker/types/Types';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { supabase } from '../../lib/supabase';
import axios from 'axios';
import { useToastStore } from '../../src/components/Toast';

const { width } = Dimensions.get('window');

type OnboardingStepData = {
  id: string;
  title: string;
  subtitle?: string;
  inputType:
    | 'text'
    | 'phone'
    | 'address'
    | 'email'
    | 'select'
    | 'country_code'
    | 'none'
    | 'phone_number_select';
  inputPlaceholder?: string;
  inputKey: string;
  options?: { label: string; value: string }[];
  isRequired?: boolean;
  validator?: (value: string) => boolean | string;
};

type OnboardingProps = {
  onComplete: (data: Record<string, string>) => void;
  initialData?: Record<string, string>;
  showBackButton?: boolean;
  steps?: OnboardingStepData[];
};

const defaultSteps: OnboardingStepData[] = [
  {
    id: 'welcome',
    title: 'Welcome to Phone SMS AI',
    subtitle: "Let's set up your business texting number",
    inputType: 'none',
    inputKey: 'none',
  },
  {
    id: 'company_name',
    title: "What's your company name?",
    inputType: 'text',
    inputPlaceholder: 'Enter company name',
    inputKey: 'name',
    isRequired: true,
    validator: (value) => value.length >= 2 || 'Company name is too short',
  },
  {
    id: 'company_phone',
    title: "What's your company phone?",
    subtitle: "This is your existing phone, not the one we'll set up",
    inputType: 'phone',
    inputPlaceholder: '(555) 123-4567',
    inputKey: 'phone',
  },
  {
    id: 'company_address',
    title: "What's your business address?",
    inputType: 'address',
    inputPlaceholder: 'Enter your address',
    inputKey: 'address',
  },
  {
    id: 'country_code',
    title: 'Choose your country',
    subtitle: 'For your new texting number',
    inputType: 'country_code',
    inputKey: 'countryCode',
    isRequired: true,
  },
  {
    id: 'choose_number',
    title: 'Choose your phone number',
    subtitle: 'Select one of the available numbers',
    inputType: 'phone_number_select',
    inputKey: 'specificNumber',
    isRequired: true,
  },
];

export default function OnboardingFlow({
  onComplete,
  initialData = {},
  showBackButton = true,
  steps = defaultSteps,
}: OnboardingProps) {
  const theme = useTheme();
  const { user } = useAuth();
  const { createCompany } = useCompanyStore();
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<Record<string, string>>(initialData);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [validatingStep, setValidatingStep] = useState(false);
  const [twilioStatus, setTwilioStatus] = useState<{
    loading: boolean;
    phoneNumber?: string;
    error?: string;
  }>({
    loading: false,
  });

  // State for country picker
  const [showCountryPicker, setShowCountryPicker] = useState(false);

  // New state for address suggestions
  const [addressSuggestions, setAddressSuggestions] = useState<string[]>([]);
  const [addressInputValue, setAddressInputValue] = useState('');
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [addressSelected, setAddressSelected] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Add a new state to track extracted location info
  const [addressLocation, setAddressLocation] = useState<{
    city?: string;
    region?: string;
    country?: string;
    countryCode?: string;
  }>({});

  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  // For text inputs that need to be referenced
  const inputRef = useRef<any>(null);

  const [availableNumbers, setAvailableNumbers] = useState<Array<{
    phoneNumber: string;
    friendlyName: string;
    locality?: string;
    region?: string;
    postalCode?: string;
    capabilities?: any;
    matchType?: 'exact' | 'region' | 'other' | 'postal' | 'city';
  }>>([]);
  const [loadingNumbers, setLoadingNumbers] = useState(false);
  const [numbersError, setNumbersError] = useState<string | null>(null);
  const [retryableError, setRetryableError] = useState<boolean>(false);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);
  const [locationStats, setLocationStats] = useState<{
    exactMatches: number;
    regionMatches: number;
    otherNumbers: number;
    postalMatches?: number;
    cityMatches?: number;
    requestedRegion?: string;
    requestedCity?: string;
    requestedPostal?: string;
  } | null>(null);

  // Add this after the twilioStatus state
  const [verificationStatus, setVerificationStatus] = useState<{
    loading: boolean;
    verified?: boolean;
    error?: string;
  }>({
    loading: false
  });

  // Focus input on step change if needed
  useEffect(() => {
    const currentStepData = steps[currentStep];
    if (
      ['text', 'phone', 'address', 'email'].includes(
        currentStepData?.inputType
      ) &&
      inputRef.current
    ) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 400);
    }
    
    // Initialize address input value if we're on the address step
    if (currentStepData?.inputType === 'address') {
      const existingAddress = formData[currentStepData.inputKey];
      if (existingAddress) {
        setAddressInputValue(existingAddress);
        setAddressSelected(true);
      } else {
        setAddressInputValue('');
        setAddressSelected(false);
      }
    }
  }, [currentStep, formData]);

  // Add a new useEffect to fetch numbers when country code is selected
  useEffect(() => {
    const fetchAvailableNumbers = async () => {
      // Only fetch if we're on the choose_number step and have a country code
      if (
        steps[currentStep].id === 'choose_number' && 
        formData.countryCode && 
        !availableNumbers.length && 
        !loadingNumbers
      ) {
        console.log('Starting fetching available numbers for:', {
          countryCode: formData.countryCode,
          countryIsoCode: formData.countryIsoCode,
          city: formData.city,
          region: formData.region,
          postalCode: formData.postalCode
        });
        
        setLoadingNumbers(true);
        setNumbersError(null);
        
        try {
          // Explicitly set CA for Canadian addresses, keeping the country code consistent
          let countryIsoForRequest = formData.countryIsoCode;
          if (formData.region && ['Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 
                    'Newfoundland and Labrador', 'Nova Scotia', 'Ontario', 
                    'Prince Edward Island', 'Quebec', 'Saskatchewan'].includes(formData.region)) {
            countryIsoForRequest = 'CA';
            console.log('Canadian province detected, forcing country code to CA');
          }
          
          // Get available numbers with all the location information
          const response = 
            await getAvailableTwilioNumbers(
              undefined, // Don't pass area code - let the server handle finding all numbers for the region
              countryIsoForRequest || formData.countryIsoCode || formData.countryCode, // Use ISO code if available
              { // location object with all available info
                city: formData.city,
                region: formData.region,
                postalCode: formData.postalCode
              }
            );
          
          console.log('API response:', { 
            success: response.success, 
            numbersCount: response.availableNumbers?.length, 
            error: response.error,
            message: response.message,
            suggestion: response.suggestion
          });
          
          if (response.success && response.availableNumbers && response.availableNumbers.length > 0) {
            console.log('Setting available numbers:', response.availableNumbers);
            setAvailableNumbers(response.availableNumbers);
            
            // Store location stats if available
            if (response.locationStats) {
              console.log('Location stats:', response.locationStats);
              setLocationStats(response.locationStats);
            } else {
              setLocationStats(null);
            }
            
            setRetryableError(false);
          } else {
            console.error('Error fetching numbers:', response.error);
            
            // Store any suggestion provided by the API
            if (response.suggestion) {
              setFormData(prev => ({
                ...prev,
                errorSuggestion: response.suggestion || ''
              }));
            }
            
            // Check if this is a retryable network error
            if (response.retryable) {
              setRetryableError(true);
              setRetryCountdown(15); // 15 second countdown
            } else {
              setRetryableError(false);
            }
            
            setNumbersError(response.message || response.error || 'No phone numbers available for this location. Please try a different location.');
          }
        } catch (err) {
          console.error('Exception fetching numbers:', err);
          setNumbersError(
            err instanceof Error ? err.message : 'Failed to fetch available numbers'
          );
        } finally {
          setLoadingNumbers(false);
        }
      }
    };
    
    fetchAvailableNumbers();
  }, [currentStep, formData.countryCode]);

  // Add debounce function to limit API calls
  const debounce = (func: (...args: any[]) => void, delay: number) => {
    let timer: NodeJS.Timeout;
    return (...args: any[]) => {
      clearTimeout(timer);
      timer = setTimeout(() => func(...args), delay);
    };
  };

  // Function to fetch address suggestions
  const fetchAddressSuggestions = async (input: string) => {
    if (!input || input.length < 3) {
      setAddressSuggestions([]);
        return;
      }

    setLoadingSuggestions(true);
    try {
      // Use Google Maps Places API to get address suggestions
      const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
      if (!googleMapsApiKey) {
        console.error('No Google Maps API key found');
          return;
      }

      const response = await axios.get(
        `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(input)}&types=address&key=${googleMapsApiKey}`
      );

      if (response.data.predictions) {
        const suggestions = response.data.predictions.map((prediction: any) => prediction.description);
        setAddressSuggestions(suggestions);
        setShowSuggestions(true);
      }
    } catch (error) {
      console.error('Error fetching address suggestions:', error);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  // Create debounced version of fetchAddressSuggestions
  const debouncedFetchSuggestions = useRef(
    debounce(fetchAddressSuggestions, 500)
  ).current;

  // Function to handle address input change
  const handleAddressInputChange = (text: string) => {
    setAddressInputValue(text);
    setAddressSelected(false);
    debouncedFetchSuggestions(text);
    
    // Clear error when user types
    if (error) setError(null);
  };

  // Function to handle suggestion selection
  const handleSelectSuggestion = async (suggestion: string) => {
    setAddressInputValue(suggestion);
    setFormData({
      ...formData,
      address: suggestion,
    });
    setAddressSuggestions([]);
    setShowSuggestions(false);
    setAddressSelected(true);
    
    // Extract location information from the selected address
    try {
      const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
      if (!googleMapsApiKey) {
        console.error('No Google Maps API key found');
          return;
        }
      
      // Use Geocoding API to get details about the address
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(suggestion)}&key=${googleMapsApiKey}`
      );
      
      const data = await response.json();
      
      if (data.status === 'OK' && data.results && data.results.length > 0) {
        const addressComponents = data.results[0].address_components;
        
        // Extract city, region, country, and postal code
        let city: string | undefined;
        let region: string | undefined;
        let country: string | undefined;
        let countryCode: string | undefined;
        let postalCode: string | undefined;
        
        for (const component of addressComponents) {
          const types = component.types;
          
          if (types.includes('locality')) {
            city = component.long_name;
          } else if (types.includes('administrative_area_level_1')) {
            region = component.long_name;
          } else if (types.includes('country')) {
            country = component.long_name;
            countryCode = component.short_name;
          } else if (types.includes('postal_code')) {
            postalCode = component.long_name;
          }
        }
        
        // For Canadian and US addresses, see if we can extract the area code
        // This is a heuristic approach - we'll try to use area code data in production
        if (countryCode === 'CA') {
          // Lookup based on Canadian provinces/cities
          const canadianProvinceCodes: Record<string, string[]> = {
            'Alberta': ['403', '587', '780', '825'],
            'British Columbia': ['236', '250', '604', '672', '778'],
            'Manitoba': ['204', '431'],
            'New Brunswick': ['506'],
            'Newfoundland and Labrador': ['709'],
            'Northwest Territories': ['867'],
            'Nova Scotia': ['782', '902'],
            'Nunavut': ['867'],
            'Ontario': ['226', '249', '289', '343', '365', '416', '437', '519', '548', '613', '647', '705', '807', '905'],
            'Prince Edward Island': ['782', '902'],
            'Quebec': ['418', '438', '450', '514', '579', '581', '819', '873'],
            'Saskatchewan': ['306', '639'],
            'Yukon': ['867']
          };
          
          if (region && canadianProvinceCodes[region]) {
            // Store all area codes for the region
            const areaCodes = canadianProvinceCodes[region];
            console.log(`Found ${areaCodes.length} area codes for ${region}:`, areaCodes);
          }
        }
        
        // Update formData with the extracted location data
        setFormData(prev => ({
          ...prev,
          city: city || '',
          region: region || '',
          country: country || '',
          countryCode: countryCode || '',
          postalCode: postalCode || '',
        }));
        
        console.log('Extracted location data:', {
          city,
          region,
          country,
          countryCode,
          postalCode,
        });
      }
    } catch (error) {
      console.error('Error extracting location data:', error);
    }
  };

  // Add this function to verify company
  const verifyCompany = async (companyData: {
    name: string;
    address?: string;
    city?: string;
    region?: string;
    country?: string;
  }) => {
    try {
      setVerificationStatus({ loading: true });
      
      // Use Google Places API to verify business
      const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
      if (!googleMapsApiKey) {
        throw new Error('Google Maps API key not configured');
      }

      // First, get place ID using Places API
      const searchQuery = encodeURIComponent(`${companyData.name} ${companyData.address}`);
      const placesResponse = await fetch(
        `https://maps.googleapis.com/maps/api/place/findplacefromtext/json?input=${searchQuery}&inputtype=textquery&fields=place_id,business_status&key=${googleMapsApiKey}`
      );

      const placesData = await placesResponse.json();
      
      if (placesData.status === 'OK' && placesData.candidates?.length > 0) {
        const placeId = placesData.candidates[0].place_id;
        
        // Get detailed place information
        const detailsResponse = await fetch(
          `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,formatted_address,business_status,types&key=${googleMapsApiKey}`
        );
        
        const detailsData = await detailsResponse.json();
        
        if (detailsData.status === 'OK') {
          const place = detailsData.result;
          
          // Check if it's actually a business
          const isBusinessType = place.types.some((type: string) => 
            ['establishment', 'point_of_interest', 'store', 'restaurant', 'local_business'].includes(type)
          );
          
          if (!isBusinessType) {
            setVerificationStatus({
              loading: false,
              verified: false,
              error: 'Location does not appear to be a business'
            });
            return false;
          }
          
          // Check business status
          if (place.business_status === 'OPERATIONAL') {
            setVerificationStatus({
              loading: false,
              verified: true
            });
            return true;
          } else {
            setVerificationStatus({
              loading: false,
              verified: false,
              error: 'Business appears to be closed or not operational'
            });
            return false;
          }
        }
      }
      
      setVerificationStatus({
        loading: false,
        verified: false,
        error: 'Could not verify business. Please ensure the business name and address are correct.'
      });
      return false;
      
    } catch (error) {
      console.error('Error verifying company:', error);
      setVerificationStatus({
        loading: false,
        verified: false,
        error: error instanceof Error ? error.message : 'Failed to verify business'
      });
      return false;
    }
  };

  // Add this function for manual retrying
  const handleRetryFetchNumbers = async () => {
    if (!formData.countryCode) {
      setNumbersError('Country code is required');
      return;
    }
    
    console.log('Manually retrying fetch numbers for:', {
      countryCode: formData.countryCode,
      countryIsoCode: formData.countryIsoCode,
      city: formData.city,
      region: formData.region,
      postalCode: formData.postalCode
    });
    
    setLoadingNumbers(true);
    setNumbersError(null);
    setRetryableError(false);
    setLocationStats(null); // Reset location stats
    
    try {
      // Explicitly set CA for Canadian addresses
      let countryIsoForRequest = formData.countryIsoCode;
      if (formData.region && ['Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 
                'Newfoundland and Labrador', 'Nova Scotia', 'Ontario', 
                'Prince Edward Island', 'Quebec', 'Saskatchewan'].includes(formData.region)) {
        countryIsoForRequest = 'CA';
        console.log('Canadian province detected, forcing country code to CA');
      }
      
      const response = await getAvailableTwilioNumbers(
        undefined, // Don't pass area code - let the server handle finding numbers for the region
        countryIsoForRequest || formData.countryIsoCode || formData.countryCode,
        {
          city: formData.city,
          region: formData.region,
          postalCode: formData.postalCode
        }
      );
      
      console.log('Retry API response:', response);
      
      if (response.success && response.availableNumbers && response.availableNumbers.length > 0) {
        setAvailableNumbers(response.availableNumbers);
        
        // Store location stats if available
        if (response.locationStats) {
          console.log('Location stats from retry:', response.locationStats);
          setLocationStats(response.locationStats);
        } else {
          setLocationStats(null);
        }
        
        setRetryableError(false);
      } else {
        // Store any suggestion provided by the API
        if (response.suggestion) {
          setFormData(prev => ({
            ...prev,
            errorSuggestion: response.suggestion || ''
          }));
        }
        
        // Check if this is a retryable network error
        if (response.retryable) {
          setRetryableError(true);
          setRetryCountdown(15); // 15 second countdown
        } else {
          setRetryableError(false);
        }
        
        setNumbersError(response.message || response.error || 'No phone numbers available for this location. Please try a different location.');
      }
    } catch (err) {
      console.error('Exception in retry fetch numbers:', err);
      setNumbersError(
        err instanceof Error ? err.message : 'Failed to fetch available numbers'
      );
      setRetryableError(false);
    } finally {
      setLoadingNumbers(false);
    }
  };

  // Add this useEffect after the other useEffects
  // Add countdown timer for auto-retry
  useEffect(() => {
    let timer: NodeJS.Timeout;
    
    if (retryCountdown > 0) {
      timer = setTimeout(() => {
        setRetryCountdown(prevCount => prevCount - 1);
      }, 1000);
    } else if (retryCountdown === 0 && retryableError) {
      // Auto-retry when countdown reaches zero
      handleRetryFetchNumbers();
    }
    
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [retryCountdown, retryableError]);

  const moveToNextStep = async () => {
    const currentStepData = steps[currentStep];

    // Do basic validation
    const isValidStep = validateStep(currentStepData);
    if (!isValidStep) {
      return;
    }

    // Special validation for address
    if (currentStepData?.inputType === 'address' && addressInputValue.trim().length > 0 && !addressSelected) {
      setError('Please select a valid address from the suggestions');
      return;
    }

    // Check if we're at the final step
    if (currentStep === steps.length - 1) {
      setLoading(true);

      try {
        // First verify the company if we have all the required data
        if (formData.name && formData.address) {
          const isVerified = await verifyCompany({
            name: formData.name,
            address: formData.address,
            city: formData.city,
            region: formData.region,
            country: formData.country
          });
          if (!isVerified) {
            setLoading(false);
            return;
          }
        }

        // If we have a selected phone number, create the company and assign number
        if (formData.specificNumber) {
          setTwilioStatus({ loading: true });

          // Create the company first
          const company = await createCompany({
            name: formData.name,
            phone: formData.phone || undefined,
            address: formData.address || undefined,
            city: formData.city || undefined,
            region: formData.region || undefined,
            country: formData.country || undefined,
            business_hours: formData.businessHours || '9am-5pm Monday to Friday',
            verification_status: verificationStatus.verified ? 'verified' : 'pending',
            verification_details: {
              verified_at: verificationStatus.verified ? new Date().toISOString() : undefined,
              verification_method: 'google_places',
              verification_error: verificationStatus.error || undefined
            }
          });

            if (company && company.id) {
            // Purchase the specific Twilio number
              const {
                success,
                phoneNumber,
                error: twilioError,
              } = await purchaseTwilioNumber(
                company.id,
              undefined,
              formData.countryIsoCode || formData.countryCode || '1',
              formData.specificNumber
              );

              if (success && phoneNumber) {
                setTwilioStatus({
                  loading: false,
                  phoneNumber,
                });

              // Update the company with the Twilio phone number
              try {
                await supabase
                  .from('companies')
                  .update({ twilio_phone_number: phoneNumber })
                  .eq('id', company.id);

                // Show success toast
                useToastStore.getState().show({
                  message: `Phone number ${phoneNumber} assigned successfully!`,
                  type: 'success',
                  duration: 3000
                });

                // Complete onboarding
                  onComplete({
                    ...formData,
                    twilioPhoneNumber: phoneNumber,
                  companyId: company.id
                  });
              } catch (updateErr) {
                console.error('Failed to update company with Twilio number:', updateErr);
                throw updateErr;
              }
              } else {
                setTwilioStatus({
                  loading: false,
                  error: twilioError || 'Failed to purchase phone number',
                });
              throw new Error(twilioError || 'Failed to purchase phone number');
            }
          }
            } else {
          throw new Error('No phone number selected');
        }
      } catch (err) {
        console.error('Error in final onboarding step:', err);
        setError(
          err instanceof Error ? err.message : 'An unexpected error occurred'
        );
        setLoading(false);
      }

      return;
    }

    setValidatingStep(true);

    // Animate out
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: -width,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Move to next step
      setCurrentStep(currentStep + 1);

      // Reset animation values
      translateX.setValue(width);
      opacity.setValue(0);

      // Animate in
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setValidatingStep(false);
      });
    });
  };

  const moveToPreviousStep = () => {
    if (currentStep === 0) return;

    // Animate out
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: width,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Move to previous step
      setCurrentStep(currentStep - 1);

      // Reset animation values
      translateX.setValue(-width);
      opacity.setValue(0);

      // Animate in
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    });

    // Clear any error from previous attempt
    setError(null);
  };

  const handleInputChange = (text: string) => {
    const currentStepData = steps[currentStep];
    setFormData({
      ...formData,
      [currentStepData.inputKey]: text,
    });

    // Clear error when user types
    if (error) setError(null);
  };

  const renderCurrentStep = () => {
    const currentStepData = steps[currentStep];
    const userValue = formData[currentStepData.inputKey] || '';

    return (
      <Animated.View
        style={[
          styles.stepContainer,
          {
            transform: [{ translateX }],
            opacity,
          },
        ]}
      >
        <View style={styles.stepContent}>
          <Text style={styles.stepTitle}>{currentStepData.title}</Text>

          {currentStepData.subtitle && (
            <Text style={styles.stepSubtitle}>{currentStepData.subtitle}</Text>
          )}

          {currentStepData.inputType === 'text' && (
            <TextInput
              ref={inputRef}
              style={styles.input}
              mode="outlined"
              placeholder={currentStepData.inputPlaceholder}
              value={userValue}
              onChangeText={handleInputChange}
              autoCapitalize="words"
              error={!!error}
            />
          )}

          {currentStepData.inputType === 'phone' && (
            <TextInput
              ref={inputRef}
              style={styles.input}
              mode="outlined"
              placeholder={currentStepData.inputPlaceholder}
              value={userValue}
              onChangeText={handleInputChange}
              keyboardType="phone-pad"
              error={!!error}
            />
          )}

          {currentStepData.inputType === 'address' && (
            <View style={styles.addressInputContainer}>
            <TextInput
              ref={inputRef}
              style={styles.input}
              mode="outlined"
              placeholder={currentStepData.inputPlaceholder}
                value={addressInputValue}
                onChangeText={handleAddressInputChange}
                onFocus={() => {
                  if (addressInputValue.length >= 3) {
                    setShowSuggestions(true);
                  }
                }}
              multiline
              numberOfLines={3}
              error={!!error}
            />
              
              {loadingSuggestions && (
                <ActivityIndicator style={styles.suggestionLoader} size="small" color="#8f0b0b" />
              )}
              
              {showSuggestions && addressSuggestions.length > 0 && (
                <Surface style={styles.suggestionsContainer}>
                  <FlatList
                    data={addressSuggestions}
                    keyExtractor={(item, index) => `suggestion-${index}`}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={styles.suggestionItem}
                        onPress={() => handleSelectSuggestion(item)}
                      >
                        <List.Item
                          title={item}
                          left={props => <List.Icon {...props} icon="map-marker" />}
                        />
                      </TouchableOpacity>
                    )}
                    keyboardShouldPersistTaps="handled"
                    nestedScrollEnabled={true}
                  />
                </Surface>
              )}
              
              {addressSelected && (
                <View style={styles.validAddressIndicator}>
                  <MaterialCommunityIcons name="check-circle" size={20} color="green" />
                  <Text style={styles.validAddressText}>Valid address selected</Text>
                </View>
              )}
            </View>
          )}

          {currentStepData.inputType === 'email' && (
            <TextInput
              ref={inputRef}
              style={styles.input}
              mode="outlined"
              placeholder={currentStepData.inputPlaceholder}
              value={userValue}
              onChangeText={handleInputChange}
              keyboardType="email-address"
              autoCapitalize="none"
              error={!!error}
            />
          )}

          {currentStepData.inputType === 'country_code' && (
            <View style={styles.countryPickerContainer}>
              <TouchableOpacity
                style={styles.countryPickerButton}
                onPress={() => setShowCountryPicker(true)}
              >
                <Text style={styles.countryPickerText}>
                  {userValue
                    ? `Country: ${formData.countryName || ''}`
                    : 'Tap to select country'}
                </Text>
              </TouchableOpacity>

              <CountryPicker
                show={showCountryPicker}
                lang="en"
                pickerButtonOnPress={(item: CountryItem) => {
                  console.log('Country selected:', {
                    name: item.name.en,
                    code: item.code,
                    dialCode: item.dial_code,
                  });
                  
                  // Special case handling for Canada (1) vs US (1)
                  // For countries with ambiguous dial codes, we'll prioritize the ISO code
                  setFormData({
                    ...formData,
                    [currentStepData.inputKey]: item.dial_code.replace('+', ''),
                    countryName: item.name.en,
                    countryIsoCode: item.code, // Store the ISO code (US, CA, etc.)
                  });
                  setShowCountryPicker(false);
                  if (error) setError(null);
                }}
                onBackdropPress={() => setShowCountryPicker(false)}
                style={{
                  modal: {
                    height: 500,
                    backgroundColor: 'white',
                  },
                  flag: {
                    fontSize: 24,
                  },
                  countryName: {
                    fontSize: 16,
                  },
                  dialCode: {
                    fontSize: 16,
                  },
                }}
              />
            </View>
          )}

          {currentStepData.inputType === 'select' &&
            currentStepData.options && (
              <View style={styles.optionsContainer}>
                {currentStepData.options.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.optionItem,
                      userValue === option.value && styles.optionItemSelected,
                    ]}
                    onPress={() => handleInputChange(option.value)}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        userValue === option.value && styles.optionTextSelected,
                      ]}
                    >
                      {option.label}
                    </Text>
                    {userValue === option.value && (
                      <FontAwesome name="check" size={16} color="#fff" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}

          {currentStepData.inputType === 'phone_number_select' && (
            <View style={styles.phoneNumbersContainerWrapper}>
              <View style={styles.phoneNumbersContainer}>
                {loadingNumbers ? (
                  <ActivityIndicator size="large" color="#8f0b0b" />
                ) : numbersError ? (
                  <View style={styles.infoContainer}>
                    <Text style={styles.infoText}>
                      We're currently refreshing our phone number inventory.
                    </Text>
                    
                    {formData.errorSuggestion ? (
                      <Text style={styles.suggestionText}>{formData.errorSuggestion}</Text>
                    ) : (
                      <Text style={styles.suggestionText}>
                        Phone numbers are provisioned in real-time and availability changes constantly.
                      </Text>
                    )}
                    
                    {retryableError && retryCountdown > 0 ? (
                      <View style={styles.retryContainer}>
                        <Text style={styles.retryText}>
                          Checking availability in {retryCountdown} seconds...
                        </Text>
                        <Button 
                          mode="outlined" 
                          onPress={() => setRetryCountdown(0)}
                          style={[styles.button, { marginTop: 8 }]}
                        >
                          Check Now
                        </Button>
                      </View>
                    ) : (
                      <Button 
                        mode="contained" 
                        onPress={handleRetryFetchNumbers}
                        style={[styles.button, { marginTop: 16 }]}
                      >
                        Refresh Numbers
                      </Button>
                    )}
                    
                    <Button 
                      mode="contained" 
                      onPress={moveToPreviousStep}
                      style={[styles.button, { marginTop: 16 }]}
                    >
                      Try Different Location
                    </Button>
                  </View>
                ) : (
                  <FlatList
                    data={availableNumbers}
                    keyExtractor={(item) => item.phoneNumber}
                    renderItem={({item: number}) => {
                      // Determine if this is a regional match for better display
                      let isAlbertaNumber = false;
                      let isCalgaryNumber = false;
                      
                      // Check for Calgary area code (825)
                      if (number.phoneNumber && number.phoneNumber.includes('825')) {
                        if (number.locality && number.locality.toLowerCase().includes('calgary')) {
                          isCalgaryNumber = true;
                        }
                        else if (formData.region === 'Alberta') {
                          isAlbertaNumber = true;
                        }
                      }
                      
                      // Check for Alberta region match
                      if (formData.region === 'Alberta' && number.region && 
                          (number.region.includes('AB') || number.region.includes('Alberta'))) {
                        isAlbertaNumber = true;
                      }
                      
                      // Check for postal code match
                      let isPostalMatch = false;
                      if (formData.postalCode && number.postalCode) {
                        // For Calgary postal codes (T2*, T3*)
                        if ((formData.postalCode.startsWith('T2') || formData.postalCode.startsWith('T3')) && 
                            (number.postalCode.startsWith('T2') || number.postalCode.startsWith('T3'))) {
                          isPostalMatch = true;
                        }
                      }

                      return (
                        <TouchableOpacity
                          key={number.phoneNumber}
                          style={[
                            styles.phoneNumberItem,
                            formData[currentStepData.inputKey] === number.phoneNumber && styles.phoneNumberItemSelected,
                            number.matchType === 'exact' && styles.phoneNumberItemExactMatch,
                            (number.matchType === 'region' || isAlbertaNumber) && styles.phoneNumberItemRegionMatch,
                            (number.matchType === 'postal' || isPostalMatch) && styles.phoneNumberItemPostalMatch,
                            isCalgaryNumber && styles.phoneNumberItemCityMatch,
                          ]}
                          onPress={() => handleInputChange(number.phoneNumber)}
                        >
                          <View style={styles.phoneNumberInfo}>
                            <Text style={styles.phoneNumberText}>
                              {number.friendlyName}
                            </Text>
                            {(number.locality || number.region) && (
                              <Text style={styles.phoneNumberLocation}>
                                {[number.locality, number.region]
                                  .filter(Boolean)
                                  .join(', ')}
                              </Text>
                            )}
                            {(number.matchType === 'exact' || (number.locality && number.locality.toLowerCase() === 'calgary' && formData.city && formData.city.toLowerCase() === 'calgary')) && (
                              <Text style={styles.matchBadge}>Exact match</Text>
                            )}
                            {((number.matchType === 'region' || isAlbertaNumber) && !(number.matchType === 'exact')) && (
                              <Text style={styles.regionMatchBadge}>
                                {formData.region === 'Alberta' ? 'Alberta number' : 'Region match'}
                              </Text>
                            )}
                            {(number.matchType === 'postal' || isPostalMatch) && (
                              <Text style={styles.postalMatchBadge}>Area match</Text>
                            )}
                            {isCalgaryNumber && (
                              <Text style={styles.cityMatchBadge}>Calgary number</Text>
                            )}
                          </View>
                          
                          {formData[currentStepData.inputKey] === number.phoneNumber && (
                            <MaterialCommunityIcons
                              name="check-circle"
                              size={24}
                              color="#8f0b0b"
                            />
                          )}
                        </TouchableOpacity>
                      );
                    }}
                    showsVerticalScrollIndicator={true}
                    contentContainerStyle={styles.phoneNumbersListContent}
                    ListHeaderComponent={() => {
                      // Check if we have location stats available
                      if (locationStats) {
                        const { exactMatches, regionMatches, otherNumbers, requestedCity, requestedRegion } = locationStats;
                        
                        // Format the location display
                        const location = [requestedCity, requestedRegion].filter(Boolean).join(', ');
                        
                        // Create an appropriate header message that's always positive
                        let headerMessage = '';
                        
                        if (exactMatches > 0) {
                          // We found numbers in the exact city and region
                          headerMessage = `Found ${exactMatches} number${exactMatches !== 1 ? 's' : ''} in ${location}`;
                          
                          if (regionMatches > 0) {
                            headerMessage += ` and ${regionMatches} number${regionMatches !== 1 ? 's' : ''} in ${requestedRegion}`;
                          }
                          
                          if (otherNumbers > 0) {
                            headerMessage += `. Also showing ${otherNumbers} other available number${otherNumbers !== 1 ? 's' : ''}.`;
                          }
                        } else if (regionMatches > 0) {
                          // We found numbers in the region but not the exact city
                          headerMessage = `Found ${regionMatches} number${regionMatches !== 1 ? 's' : ''} in ${requestedRegion}`;
                          
                          if (otherNumbers > 0) {
                            headerMessage += `. Also showing ${otherNumbers} other available number${otherNumbers !== 1 ? 's' : ''}.`;
                          }
                        } else if (otherNumbers > 0) {
                          // Only show what we have, without saying "no numbers available"
                          headerMessage = `Showing ${otherNumbers} available phone number${otherNumbers !== 1 ? 's' : ''} for your business.`;
                          
                          // If we have location information, add context
                          if (location) {
                            headerMessage += ` Select any number to use with your ${location} business.`;
                          }
                        }
                        
                        return headerMessage ? (
                          <View style={styles.phoneNumberListHeader}>
                            <Text style={styles.phoneNumberListHeaderText}>
                              {headerMessage}
              </Text>
                          </View>
                        ) : null;
                      }
                      
                      // Fall back to the original counting code if location stats aren't available
                      if (availableNumbers.length > 0) {
                        const requestedLocation = formData.region || formData.city;
                        
                        // Check if we have any Alberta numbers when searching for Calgary
                        if (formData.region === 'Alberta' && formData.city === 'Calgary') {
                          const albertaNumbers = availableNumbers.filter(num => 
                            (num.region && (num.region.includes('AB') || num.region.includes('Alberta'))) ||
                            (num.locality === 'Calgary')
                          );
                          
                          if (albertaNumbers.length > 0) {
                            return (
                              <View style={styles.phoneNumberListHeader}>
                                <Text style={styles.phoneNumberListHeaderText}>
                                  {`Found ${albertaNumbers.length} number${albertaNumbers.length !== 1 ? 's' : ''} in Alberta. Numbers from your region are listed first.`}
                                </Text>
                              </View>
                            );
                          }
                        }
                        
                        // Count numbers by region to show distribution
                        const regionCount: Record<string, number> = {};
                        let matchingRegionCount = 0;
                        
                        availableNumbers.forEach(num => {
                          const region = num.region || 'Unknown';
                          
                          if (!regionCount[region]) {
                            regionCount[region] = 0;
                          }
                          regionCount[region]++;
                          
                          // Count numbers that match requested region
                          if (region && formData.region) {
                            const normalizedRegion = region.toLowerCase();
                            const normalizedRequested = formData.region.toLowerCase();
                            if (
                              normalizedRegion.includes(normalizedRequested) || 
                              normalizedRequested.includes(normalizedRegion) ||
                              (formData.region === 'Alberta' && (region.includes('AB') || region.includes('Alberta')))
                            ) {
                              matchingRegionCount++;
                            }
                          }
                        });
                        
                        // If we have numbers from multiple regions, show info
                        const regionsFound = Object.keys(regionCount);
                        const totalNumbers = availableNumbers.length;
                        
                        // Always frame the message positively
                        let headerMessage = '';
                        if (matchingRegionCount > 0) {
                          headerMessage = `Found ${matchingRegionCount} number${matchingRegionCount !== 1 ? 's' : ''} in your selected region. ${totalNumbers - matchingRegionCount > 0 ? `Also showing ${totalNumbers - matchingRegionCount} additional option${totalNumbers - matchingRegionCount !== 1 ? 's' : ''}.` : ''}`;
                        } else {
                          headerMessage = `Showing ${totalNumbers} available phone number${totalNumbers !== 1 ? 's' : ''} for your business.`;
                          
                          // If we know the location, add context
                          if (requestedLocation) {
                            headerMessage += ` Select any number to use with your ${requestedLocation} business.`;
                          }
                        }
                        
                        return (
                          <View style={styles.phoneNumberListHeader}>
                            <Text style={styles.phoneNumberListHeaderText}>
                              {headerMessage}
                            </Text>
                          </View>
                        );
                      }
                      
                      return null;
                    }}
                  />
                )}
              </View>
            </View>
          )}

          {error && <Text style={styles.errorText}>{error}</Text>}
        </View>

        <View style={styles.buttonContainer}>
          {showBackButton && currentStep > 0 && (
            <Button
              mode="outlined"
              onPress={moveToPreviousStep}
              style={styles.backButton}
              disabled={validatingStep || loading}
            >
              Back
            </Button>
          )}

          <Button
            mode="contained"
            onPress={moveToNextStep}
            style={styles.nextButton}
            loading={validatingStep || loading || twilioStatus.loading}
            disabled={validatingStep || loading || twilioStatus.loading}
          >
            {currentStep === steps.length - 1 ? 'Finish' : 'Next'}
          </Button>
        </View>
      </Animated.View>
    );
  };

  const renderProgressIndicator = () => {
    return (
      <View style={styles.progressContainer}>
        {steps.map((_, index) => (
          <View
            key={index}
            style={[
              styles.progressDot,
              index <= currentStep && styles.progressDotActive,
            ]}
          />
        ))}
      </View>
    );
  };

  // Function to validate current step
  function validateStep(step: any) {
    if (step.isRequired) {
      const value = formData[step.inputKey] || '';
      
      if (!value) {
        setError('This field is required');
        return false;
      }
      
      if (step.validator) {
        const validatorResult = step.validator(value);
        if (typeof validatorResult === 'string') {
          setError(validatorResult);
          return false;
        } else if (validatorResult === false) {
          setError('Please enter a valid value');
          return false;
        }
      }
    }
    return true;
  }

  // Add a new useEffect to test API connectivity when reaching the phone number step
  useEffect(() => {
    const checkApiConnectivity = async () => {
      // Only check when we reach the phone number selection step
      if (steps[currentStep].id === 'choose_number') {
        console.log('Testing API connectivity...');

        // We'll just do a silent connectivity check to log information
        // but won't show any alerts to the user
        try {
          // Check basic internet connectivity
          let isConnected = true;
          
          try {
            const connectivityTest = await fetch('https://www.google.com', { 
              method: 'HEAD',
            });
            
            isConnected = connectivityTest.ok;
          } catch (netError) {
            console.error('Network connectivity check failed:', netError);
            isConnected = false;
          }

          console.log('Network connectivity test result:', isConnected);
          
          // Silent logging only, no alerts
          if (!isConnected) {
            console.error('Network appears to be offline');
            return;
          }
          
          // Test API server connectivity silently
          const apiUrl = process.env.EXPO_PUBLIC_API_URL || 'https://phone-sms-ai.vercel.app';
          console.log('Testing connection to API server:', apiUrl);
          
          try {
            const response = await fetch(`${apiUrl}/api/health-check`, { 
              method: 'GET',
            });
            
            console.log('API connectivity test:', {
              status: response.status,
              ok: response.ok
            });
          } catch (apiError) {
            console.error('API server connectivity test failed:', apiError);
            
            // Silent fallback test
            try {
              console.log('Trying direct connection to Twilio endpoint...');
              const twilioResponse = await fetch(`${apiUrl}/api/twilio/available-numbers?countryCode=US`);
              console.log('Direct Twilio endpoint test:', {
                status: twilioResponse.status,
                ok: twilioResponse.ok
              });
            } catch (twilioError) {
              console.error('Direct Twilio endpoint test failed:', twilioError);
            }
          }
        } catch (error) {
          console.error('API connectivity test failed:', error);
        }
      }
    };
    
    checkApiConnectivity();
  }, [currentStep]);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      <View style={styles.progressIndicatorContainer}>
        {renderProgressIndicator()}
      </View>
      
      <View style={styles.container}>
        {renderCurrentStep()}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  progressIndicatorContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 12,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ddd',
    marginHorizontal: 4,
  },
  progressDotActive: {
    backgroundColor: '#8f0b0b',
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  stepContainer: {
    flex: 1,
    width: '100%',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  stepContent: {
    alignItems: 'center',
    marginTop: 20,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  stepSubtitle: {
    fontSize: 16,
    marginBottom: 24,
    textAlign: 'center',
    opacity: 0.7,
  },
  input: {
    width: '100%',
    marginTop: 12,
  },
  countryPickerContainer: {
    width: '100%',
    marginTop: 12,
  },
  countryPickerButton: {
    width: '100%',
    padding: 15,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 4,
    backgroundColor: '#f9f9f9',
  },
  countryPickerText: {
    fontSize: 16,
    textAlign: 'center',
  },
  optionsContainer: {
    width: '100%',
    marginTop: 16,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginBottom: 12,
  },
  optionItemSelected: {
    backgroundColor: '#8f0b0b',
    borderColor: '#8f0b0b',
  },
  optionText: {
    fontSize: 16,
  },
  optionTextSelected: {
    color: '#fff',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 30,
  },
  backButton: {
    flex: 1,
    marginRight: 8,
  },
  nextButton: {
    flex: 2,
    backgroundColor: '#8f0b0b',
  },
  errorText: {
    color: 'red',
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  successContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e6ffed',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
    width: '100%',
  },
  successText: {
    color: 'green',
    marginLeft: 8,
  },
  phoneNumbersContainerWrapper: {
    width: '100%',
    marginTop: 16,
    marginBottom: 16,
    flex: 1,
  },
  phoneNumbersContainer: {
    width: '100%',
    height: 300, // Fixed height to ensure scrolling works
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
  },
  phoneNumbersListContent: {
    paddingVertical: 8,
  },
  phoneNumberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    backgroundColor: '#f9f9f9',
  },
  phoneNumberItemSelected: {
    borderColor: '#8f0b0b',
    borderWidth: 2,
    backgroundColor: '#fff',
  },
  phoneNumberInfo: {
    flex: 1,
  },
  phoneNumberText: {
    fontSize: 18,
    fontWeight: '500',
  },
  phoneNumberLocation: {
    fontSize: 14,
    fontWeight: '500',
    color: '#555',
    marginTop: 4,
  },
  errorContainer: {
    padding: 16,
    backgroundColor: '#ffeeee',
    borderRadius: 8,
    alignItems: 'center',
  },
  addressInputContainer: {
    width: '100%',
    position: 'relative',
    zIndex: 100,
  },
  suggestionsContainer: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    maxHeight: 200,
    elevation: 5,
    borderRadius: 4,
    backgroundColor: '#fff',
    zIndex: 1000,
    marginTop: 4,
  },
  suggestionItem: {
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  suggestionLoader: {
    position: 'absolute',
    right: 12,
    top: 24,
  },
  validAddressIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  validAddressText: {
    marginLeft: 4,
    color: 'green',
    fontSize: 14,
  },
  button: {
    marginVertical: 8,
  },
  suggestionText: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    marginBottom: 8,
    textAlign: 'center',
  },
  retryContainer: {
    marginTop: 12,
    alignItems: 'center',
  },
  retryText: {
    color: '#666',
    marginBottom: 8,
  },
  phoneNumberListHeader: {
    padding: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    marginBottom: 8,
  },
  phoneNumberListHeaderText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  phoneNumberItemExactMatch: {
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  phoneNumberItemRegionMatch: {
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  matchBadge: {
    backgroundColor: '#4CAF50',
    color: 'white',
    fontSize: 10,
    padding: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  regionMatchBadge: {
    backgroundColor: '#2196F3',
    color: 'white',
    fontSize: 10,
    padding: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  infoContainer: {
    padding: 16,
    backgroundColor: '#f5f5f9',
    borderRadius: 8,
    alignItems: 'center',
  },
  infoText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#555',
    textAlign: 'center',
    marginBottom: 8,
  },
  phoneNumberItemPostalMatch: {
    borderLeftWidth: 4,
    borderLeftColor: '#9C27B0', // Purple
  },
  phoneNumberItemCityMatch: {
    borderLeftWidth: 4,
    borderLeftColor: '#00BCD4', // Cyan
  },
  postalMatchBadge: {
    backgroundColor: '#9C27B0',
    color: 'white',
    fontSize: 10,
    padding: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  cityMatchBadge: {
    backgroundColor: '#00BCD4',
    color: 'white',
    fontSize: 10,
    padding: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
});
