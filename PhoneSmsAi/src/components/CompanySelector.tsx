import React, { useEffect, useRef, useState } from 'react';
import { 
  View, 
  Modal, 
  StyleSheet, 
  TouchableOpacity, 
  Animated, 
  Dimensions, 
  ScrollView,
  TouchableWithoutFeedback,
  FlatList,
  LogBox,
  Platform
} from 'react-native';
import { Text, Avatar, IconButton, Divider, Button } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useCompanyStore } from '../stores/CompanyStore';
import { selectCompany } from '../utils/companyUtils';
import { useAuth } from '../../contexts/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ReorderCompaniesSheet } from './ReorderCompaniesSheet';

// Fix: Log gesture issues for debugging
LogBox.ignoreLogs(['Sending `onAnimatedValueUpdate` with no listeners registered']);

interface CompanySelectorProps {
  visible: boolean;
  onDismiss: () => void;
}

export function CompanySelector({ visible, onDismiss }: CompanySelectorProps) {
  const { user } = useAuth();
  const router = useRouter();
  const { company, companies, setCompanies } = useCompanyStore();
  const [editMode, setEditMode] = useState(false);
  const [reorderedCompanies, setReorderedCompanies] = useState(companies);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const { height } = Dimensions.get('window');
  const [reorderVisible, setReorderVisible] = useState(false);
  
  // Debug log on component mounts
  useEffect(() => {
    console.log('CompanySelector mounted, companies:', companies.length);
    console.log('Platform:', Platform.OS, Platform.Version);
    
    return () => console.log('CompanySelector unmounted');
  }, []);
  
  // Update reordered companies when companies change
  useEffect(() => {
    if (companies && companies.length > 0) {
      console.log('Companies updated in selector:', companies.length);
      setReorderedCompanies([...companies]);
    }
  }, [companies]);
  
  useEffect(() => {
    if (visible) {
      console.log('CompanySelector becoming visible');
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      console.log('CompanySelector hiding');
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
      setEditMode(false); // Reset edit mode when closing
    }
  }, [visible, slideAnim]);

  const handleCompanyChange = async (companyId: string) => {
    if (!editMode) {
      console.log('Selecting company:', companyId);
      
      // Set loading state in the company store BEFORE dismissing modal
      useCompanyStore.setState({ loading: true });
      
      // Start the company selection process
      selectCompany(companyId, router);
      
      // Dismiss modal AFTER selection has been initiated
      // Add a slight delay to ensure loading state is visible
      setTimeout(() => {
        onDismiss();
      }, 50);
    }
  };
  
  const handleBackToHub = () => {
    console.log('Navigating back to hub');
    onDismiss();
    useCompanyStore.setState({ company: null, loading: false });
    router.navigate('/(auth)/company-select');
  };
  
  const toggleEditMode = () => {
    console.log('Toggling edit mode, current state:', editMode);
    setEditMode(!editMode);
  };
  
  // Simplified manual reordering functions
  const moveItemUp = (index: number) => {
    if (index <= 0) return;
    
    console.log('Moving item up:', index);
    const newOrder = [...reorderedCompanies];
    const temp = newOrder[index];
    newOrder[index] = newOrder[index - 1];
    newOrder[index - 1] = temp;
    setReorderedCompanies(newOrder);
  };
  
  const moveItemDown = (index: number) => {
    if (index >= reorderedCompanies.length - 1) return;
    
    console.log('Moving item down:', index);
    const newOrder = [...reorderedCompanies];
    const temp = newOrder[index];
    newOrder[index] = newOrder[index + 1];
    newOrder[index + 1] = temp;
    setReorderedCompanies(newOrder);
  };
  
  const saveCompanyOrder = async () => {
    try {
      console.log('Saving company order');
      // Save to local storage only
      await AsyncStorage.setItem('companyOrder', JSON.stringify(
        reorderedCompanies.map(c => c.id)
      ));
      
      // Update global state
      setCompanies(reorderedCompanies);
      
      // Exit edit mode
      setEditMode(false);
    } catch (error) {
      console.error('Error saving company order:', error);
    }
  };

  // Calculate transform for slide up animation
  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [height, 0],
  });
  
  const renderCompanyItem = ({ item, index }: { item: any, index: number }) => {
    console.log('Rendering company item:', item.name, index);
    return (
      <TouchableOpacity
        key={item.id}
        style={[
          styles.companyItem,
          item.id === company?.id && styles.activeCompany,
          editMode && styles.editModeItem
        ]}
        onPress={() => !editMode && handleCompanyChange(item.id)}
        disabled={editMode}
      >
        <View style={styles.companyInfo}>
          <Avatar.Text 
            size={40} 
            label={item.name.substring(0, 2).toUpperCase()}
            style={{ backgroundColor: item.id === company?.id ? "#8f0b0b" : "#eee" }}
            color={item.id === company?.id ? "#fff" : "#666"}
          />
          <View style={styles.companyTextContainer}>
            <Text style={styles.companyName}>{item.name}</Text>
            {item.id === company?.id && (
              <Text style={styles.companyScore}>Current</Text>
            )}
          </View>
        </View>
        
        {editMode ? (
          <View style={styles.reorderButtons}>
            <IconButton
              icon="arrow-up"
              size={20}
              iconColor="#666"
              onPress={() => moveItemUp(index)}
              disabled={index === 0}
            />
            <IconButton
              icon="arrow-down"
              size={20}
              iconColor="#666"
              onPress={() => moveItemDown(index)}
              disabled={index === reorderedCompanies.length - 1}
            />
          </View>
        ) : (
          <View style={styles.selectButton}>
            {item.id === company?.id ? (
              <IconButton
                icon="check"
                size={20}
                iconColor="#8f0b0b"
              />
            ) : (
              <Text style={styles.selectText}>Select</Text>
            )}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  console.log('Rendering CompanySelector, editMode:', editMode);
  
  const handleReorderPress = () => {
    onDismiss(); // Close the company selector
    setTimeout(() => {
      setReorderVisible(true); // Show the reorder sheet
    }, 300);
  };
  
  return (
    <>
      <Modal
        visible={visible}
        transparent={true}
        animationType="none"
        onRequestClose={onDismiss}
      >
        <TouchableWithoutFeedback onPress={onDismiss}>
          <View style={styles.backdrop}>
            <TouchableWithoutFeedback>
              <Animated.View 
                style={[
                  styles.container,
                  { transform: [{ translateY }] }
                ]}
              >
                {/* Draggable handle */}
                <View style={styles.dragHandle}>
                  <View style={styles.dragIndicator} />
                </View>
                
                {/* Header with buttons */}
                <View style={styles.header}>
                  <IconButton 
                    icon={editMode ? "close" : "arrow-left"} 
                    size={24} 
                    iconColor="#666" 
                    onPress={editMode ? toggleEditMode : handleBackToHub}
                  />
                  <Text style={styles.headerTitle}>
                    {editMode ? "Reorder Companies" : "Switch Company"}
                  </Text>
                  {editMode ? (
                    <Button
                      mode="contained"
                      onPress={saveCompanyOrder}
                      style={styles.saveButton}
                    >
                      Save
                    </Button>
                  ) : (
                    <IconButton 
                      icon="pencil-outline"
                      size={24} 
                      iconColor="#8f0b0b"
                      onPress={handleReorderPress}
                    />
                  )}
                </View>
                
                {!editMode && (
                  <View style={styles.profileSection}>
                    <Avatar.Text 
                      size={60} 
                      label={user?.email?.substring(0, 2).toUpperCase() || "??"} 
                      style={{ backgroundColor: "#eee" }}
                      color="#666"
                    />
                    <View style={styles.profileInfo}>
                      <Text style={styles.username}>{user?.email?.split('@')[0] || "User"}</Text>
                      <Text style={styles.email}>{user?.email}</Text>
                    </View>
                  </View>
                )}
                
                <Divider style={styles.divider} />
                
                {/* Companies list - simplified to regular FlatList */}
                <FlatList
                  data={reorderedCompanies.filter(c => c.status === 'active')}
                  keyExtractor={item => item.id}
                  renderItem={renderCompanyItem}
                  style={styles.companiesList}
                />
                
                {/* Help text for edit mode */}
                {editMode && (
                  <View style={styles.helpTextContainer}>
                    <Text style={styles.helpText}>
                      Use the arrows to change the order of your companies
                    </Text>
                  </View>
                )}
                
                {/* Manage companies button */}
                {!editMode && (
                  <TouchableOpacity 
                    style={styles.manageButton}
                    onPress={handleBackToHub}
                  >
                    <Text style={styles.manageButtonText}>Manage Companies</Text>
                  </TouchableOpacity>
                )}
              </Animated.View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
      
      <ReorderCompaniesSheet
        visible={reorderVisible}
        onDismiss={() => setReorderVisible(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 30,
    maxHeight: '90%',
  },
  dragHandle: {
    width: '100%',
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
  },
  dragIndicator: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#ccc',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  profileInfo: {
    marginLeft: 16,
  },
  username: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  email: {
    fontSize: 14,
    color: '#666',
  },
  divider: {
    height: 1,
    backgroundColor: '#eee',
  },
  companiesList: {
    maxHeight: 400,
  },
  companyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  activeCompany: {
    backgroundColor: '#f9f9f9',
  },
  companyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  companyTextContainer: {
    marginLeft: 16,
    flex: 1,
  },
  companyName: {
    fontSize: 16,
    fontWeight: '500',
  },
  companyScore: {
    fontSize: 14,
    color: '#666',
  },
  manageButton: {
    padding: 16,
    alignItems: 'center',
    marginTop: 10,
  },
  manageButtonText: {
    color: '#8f0b0b',
    fontWeight: '600',
    fontSize: 16,
  },
  saveButton: {
    backgroundColor: '#8f0b0b',
    marginRight: 8,
  },
  editModeItem: {
    backgroundColor: '#f9f9f9',
    borderLeftWidth: 3,
    borderLeftColor: '#8f0b0b',
  },
  reorderButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectButton: {
    paddingHorizontal: 10,
  },
  selectText: {
    color: '#8f0b0b',
    fontWeight: '500',
  },
  helpTextContainer: {
    padding: 16,
    alignItems: 'center',
  },
  helpText: {
    color: '#666',
    fontStyle: 'italic',
    textAlign: 'center',
  },
}); 