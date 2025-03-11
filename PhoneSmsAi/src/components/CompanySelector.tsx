import React, { useEffect, useRef, useState } from 'react';
import { 
  View, 
  Modal, 
  StyleSheet, 
  TouchableOpacity, 
  Animated, 
  Dimensions, 
  ScrollView,
  TouchableWithoutFeedback
} from 'react-native';
import { Text, Avatar, IconButton, Divider, Button } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useCompanyStore } from '../stores/CompanyStore';
import { selectCompany } from '../utils/companyUtils';
import { useAuth } from '../../contexts/AuthContext';
import DraggableFlatList, { RenderItemParams } from 'react-native-draggable-flatlist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../../lib/supabase';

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
  
  // Update reordered companies when companies change
  useEffect(() => {
    if (companies && companies.length > 0) {
      setReorderedCompanies([...companies]);
    }
  }, [companies]);
  
  useEffect(() => {
    if (visible) {
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
      setEditMode(false); // Reset edit mode when closing
    }
  }, [visible, slideAnim]);

  const handleCompanyChange = (companyId: string) => {
    if (!editMode) {
      onDismiss();
      selectCompany(companyId, router);
    }
  };
  
  const handleBackToHub = () => {
    onDismiss();
    useCompanyStore.setState({ company: null, loading: false });
    router.navigate('/(auth)/company-select');
  };
  
  const toggleEditMode = () => {
    setEditMode(!editMode);
  };
  
  const saveCompanyOrder = async () => {
    try {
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
  
  const renderCompanyItem = ({ item, drag, isActive }: RenderItemParams<any>) => {
    return (
      <TouchableOpacity
        key={item.id}
        style={[
          styles.companyItem,
          item.id === company?.id && styles.activeCompany,
          isActive && styles.draggingItem,
          editMode && styles.editModeItem
        ]}
        onLongPress={editMode ? drag : undefined}
        delayLongPress={100}
        onPress={() => handleCompanyChange(item.id)}
      >
        <View style={styles.companyInfo}>
          {editMode && (
            <IconButton
              icon="drag-horizontal-variant"
              size={24}
              iconColor="#ff0000"
              style={styles.dragHandle}
            />
          )}
          <Avatar.Text 
            size={40} 
            label={item.name.substring(0, 2).toUpperCase()}
            backgroundColor={item.id === company?.id ? "#ff0000" : "#eee"}
            color={item.id === company?.id ? "#fff" : "#666"}
          />
          <View style={styles.companyTextContainer}>
            <Text style={styles.companyName}>{item.name}</Text>
            {item.id === company?.id && (
              <Text style={styles.companyScore}>Current</Text>
            )}
            {editMode && (
              <Text style={styles.dragHint}>Hold and drag to reorder</Text>
            )}
          </View>
        </View>
        
        {!editMode && item.id === company?.id && (
          <IconButton
            icon="check"
            size={20}
            iconColor="#ff0000"
          />
        )}
      </TouchableOpacity>
    );
  };

  return (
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
                    iconColor="#ff0000"
                    onPress={toggleEditMode}
                  />
                )}
              </View>
              
              {!editMode && (
                <View style={styles.profileSection}>
                  <Avatar.Text 
                    size={60} 
                    label={user?.email?.substring(0, 2).toUpperCase() || "??"} 
                    backgroundColor="#eee"
                    color="#666"
                  />
                  <View style={styles.profileInfo}>
                    <Text style={styles.username}>{user?.email?.split('@')[0] || "User"}</Text>
                    <Text style={styles.email}>{user?.email}</Text>
                  </View>
                </View>
              )}
              
              <Divider style={styles.divider} />
              
              {/* Companies list */}
              {editMode ? (
                <DraggableFlatList
                  data={reorderedCompanies.filter(c => c.status === 'active')}
                  keyExtractor={item => item.id}
                  renderItem={renderCompanyItem}
                  onDragEnd={({ data }) => setReorderedCompanies(data)}
                  style={styles.companiesList}
                />
              ) : (
                <ScrollView style={styles.companiesList}>
                  {reorderedCompanies
                    .filter((c) => c.status === 'active')
                    .map((c) => renderCompanyItem({ item: c, drag: () => {}, isActive: false }))}
                </ScrollView>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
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
  draggingItem: {
    backgroundColor: '#f0f0f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  companyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dragHandle: {
    marginRight: 8,
  },
  companyTextContainer: {
    marginLeft: 16,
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
    color: '#ff0000',
    fontWeight: '600',
    fontSize: 16,
  },
  saveButton: {
    backgroundColor: '#ff0000',
    marginRight: 8,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 14,
  },
  editModeItem: {
    backgroundColor: '#f9f9f9',
    borderLeftWidth: 3,
    borderLeftColor: '#ff0000',
  },
  dragHint: {
    fontSize: 12,
    color: '#ff0000',
    fontStyle: 'italic',
  },
}); 