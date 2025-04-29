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
  }>>([]);
  const [loadingNumbers, setLoadingNumbers] = useState(false);
  const [numbersError, setNumbersError] = useState<string | null>(null);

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
        setLoadingNumbers(true);
        setNumbersError(null);
        
        try {
          // Get available numbers directly without creating company first
          const { success, availableNumbers: numbers, error } = 
            await getAvailableTwilioNumbers(
              undefined, // areaCode
              formData.countryCode, // countryCode
              { // location object
                city: formData.city,
                region: formData.region,
                postalCode: formData.postalCode
              }
            );
          
          if (success && numbers && numbers.length > 0) {
            setAvailableNumbers(numbers);
          } else {
            setNumbersError(error || 'No phone numbers available. Please try a different country.');
          }
        } catch (err) {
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
        
        // Update formData with the extracted location data
        setFormData(prev => ({
          ...prev,
          city: city || '',
          region: region || '',
          country: country || '',
          countryCode: countryCode || '',
          postalCode: postalCode || ''
        }));
        
        console.log('Extracted location data:', {
          city,
          region,
          country,
          countryCode,
          postalCode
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

  // Add this function to fetch available numbers
  const fetchAvailableNumbers = async () => {
    if (!formData.countryCode) {
      setNumbersError('Country code is required');
      return;
    }

    setLoadingNumbers(true);
    setNumbersError(null);

    try {
      // Get available numbers using location data
      const { success, availableNumbers: numbers, error } = await getAvailableTwilioNumbers(
        undefined, // No area code needed since we're using location
        formData.countryCode,
        formData.city || formData.region || formData.postalCode ? {
          city: formData.city || undefined,
          region: formData.region || undefined,
          postalCode: formData.postalCode || undefined
        } : undefined
      );

      if (success && numbers && numbers.length > 0) {
        setAvailableNumbers(numbers);
      } else {
        setNumbersError(error || 'No phone numbers available for this location. Please try a different area.');
      }
    } catch (err) {
      setNumbersError(
        err instanceof Error ? err.message : 'Failed to fetch available phone numbers'
      );
    } finally {
      setLoadingNumbers(false);
    }
  };

  const moveToNextStep = async () => {
    const currentStepData = steps[currentStep];

    // Do basic validation
    const isValidStep = validateStep(currentStepData);
    if (!isValidStep) {
      return;
    }

    // Special validation for address
    if (currentStepData?.inputType === 'address' && !addressSelected) {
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
              formData.countryCode || '1',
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

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      router.replace('/(auth)/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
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
                    ? `Selected: ${userValue}`
                    : 'Tap to select country'}
                </Text>
              </TouchableOpacity>

              <CountryPicker
                show={showCountryPicker}
                lang="en"
                pickerButtonOnPress={(item: CountryItem) => {
                  setFormData({
                    ...formData,
                    [currentStepData.inputKey]: item.dial_code.replace('+', ''),
                    countryName: item.name.en,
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
                  <View style={styles.errorContainer}>
                    <Text style={styles.errorText}>{numbersError}</Text>
                    <Button 
                      mode="contained" 
                      onPress={moveToPreviousStep}
                      style={[styles.button, { marginTop: 16 }]}
                    >
                      Try different country
                    </Button>
                  </View>
                ) : (
                  <FlatList
                    data={availableNumbers}
                    keyExtractor={(item) => item.phoneNumber}
                    renderItem={({item: number}) => (
                      <TouchableOpacity
                        key={number.phoneNumber}
                        style={[
                          styles.phoneNumberItem,
                          formData[currentStepData.inputKey] === number.phoneNumber && styles.phoneNumberItemSelected,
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
                        </View>
                        
                        {formData[currentStepData.inputKey] === number.phoneNumber && (
              <MaterialCommunityIcons
                name="check-circle"
                size={24}
                            color="#8f0b0b"
              />
                        )}
                      </TouchableOpacity>
                    )}
                    showsVerticalScrollIndicator={true}
                    contentContainerStyle={styles.phoneNumbersListContent}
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

  // Add sign out button
  const renderSignOutButton = () => (
    <TouchableOpacity
      style={styles.signOutButton}
      onPress={handleSignOut}
      activeOpacity={0.7}
    >
      <Icon name="logout" size={20} color="#8F0B0B" />
      <Text style={styles.signOutText}>Sign Out</Text>
    </TouchableOpacity>
  );

  // Add back button
  const renderBackButton = () => (
    <TouchableOpacity
      style={styles.backButton}
      onPress={moveToPreviousStep}
      activeOpacity={0.7}
    >
      <Icon name="arrow-back" size={24} color="#8F0B0B" />
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      {/* Add header with back and sign out buttons */}
      <View style={styles.header}>
        {currentStep > 0 && renderBackButton()}
        {renderSignOutButton()}
      </View>

      <View style={styles.progressIndicatorContainer}>
        {renderProgressIndicator()}
      </View>
      
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {renderCurrentStep()}
      </ScrollView>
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
  signOutButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 5,
    zIndex: 10,
  },
  signOutText: {
    marginLeft: 5,
    color: '#8F0B0B',
    fontWeight: '500',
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
    opacity: 0.7,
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 60 : 20,
    paddingBottom: 10,
    width: '100%',
    zIndex: 10,
  },
});
