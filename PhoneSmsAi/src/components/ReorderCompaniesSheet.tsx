import React, { useEffect, useState, useRef } from 'react';
import { 
  View, 
  Modal, 
  StyleSheet, 
  TouchableOpacity, 
  Text,
  StatusBar,
  Platform,
  Dimensions
} from 'react-native';
import { Avatar, IconButton } from 'react-native-paper';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withTiming 
} from 'react-native-reanimated';
import DraggableFlatList from 'react-native-draggable-flatlist';
import { useCompanyStore } from '../stores/CompanyStore';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ReorderCompaniesSheetProps {
  visible: boolean;
  onDismiss: () => void;
}

export function ReorderCompaniesSheet({ visible, onDismiss }: ReorderCompaniesSheetProps) {
  const { companies, company: currentCompany, setCompanies } = useCompanyStore();
  const [orderedCompanies, setOrderedCompanies] = useState(companies);
  const [dragging, setDragging] = useState(false);
  const flatListRef = useRef(null);
  const { width } = Dimensions.get('window');
  
  // Reset ordered companies when component becomes visible
  useEffect(() => {
    if (visible) {
      setOrderedCompanies([...companies]);
    }
  }, [visible, companies]);
  
  // Save the new order
  const saveOrder = async () => {
    try {
      // Save to AsyncStorage
      await AsyncStorage.setItem('companyOrder', JSON.stringify(
        orderedCompanies.map(c => c.id)
      ));
      
      // Update global state
      setCompanies(orderedCompanies);
      onDismiss();
    } catch (error) {
      console.error('Error saving company order:', error);
    }
  };
  
  // More smooth animation config
  const animationConfig = {
    damping: 50,
    mass: 0.3,
    stiffness: 200,
    overshootClamping: true,
    restDisplacementThreshold: 0.01,
    restSpeedThreshold: 0.01,
  };
  
  const renderItem = ({ item, drag, isActive }) => {
    const isCurrentCompany = item.id === currentCompany?.id;
    
    // When a drag starts
    const onDragStart = () => {
      setDragging(true);
    };
    
    return (
      <Animated.View>
        <TouchableOpacity
          onLongPress={() => {
            onDragStart();
            drag();
          }}
          delayLongPress={100}
          disabled={isActive}
          style={[
            styles.companyItem,
            isActive && styles.activeItem,
            isCurrentCompany && styles.currentCompanyItem
          ]}
        >
          <View style={styles.companyInfo}>
            <Avatar.Text 
              size={40} 
              label={item.name.substring(0, 2).toUpperCase()}
              style={{backgroundColor: isCurrentCompany ? "#ff0000" : "#eee"}}
              color={isCurrentCompany ? "#fff" : "#666"}
            />
            <View style={styles.companyTextContainer}>
              <Text style={styles.companyName}>{item.name}</Text>
              {isCurrentCompany && (
                <Text style={styles.currentLabel}>Current</Text>
              )}
            </View>
          </View>
          
          <View style={styles.dragHandle}>
            <IconButton 
              icon="drag"
              size={24}
              iconColor="#777"
            />
            <Text style={styles.dragHintBolder}>Long press to drag</Text>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };
  
  if (!visible) return null;
  
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onDismiss}
    >
      <GestureHandlerRootView style={{flex: 1}}>
        <View style={styles.container}>
          <StatusBar barStyle="dark-content" />
          
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Edit Dashboard Order</Text>
            <TouchableOpacity 
              style={styles.doneButton}
              onPress={saveOrder}
            >
              <Text style={styles.doneButtonText}>DONE</Text>
            </TouchableOpacity>
          </View>
          
          {/* List of companies */}
          <DraggableFlatList
            ref={flatListRef}
            data={orderedCompanies}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            onDragEnd={({ data }) => {
              setOrderedCompanies(data);
              setDragging(false);
            }}
            onDragBegin={() => setDragging(true)}
            contentContainerStyle={styles.listContent}
            activationDistance={10}
            animationConfig={animationConfig}
            dragItemOverflow={true}
            autoscrollSpeed={50}
            dragHitSlop={{ top: 0, bottom: 0, left: 0, right: 0 }}
            containerStyle={{ flex: 1 }}
            autoScrollThreshold={100}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
          />
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    paddingTop: Platform.OS === 'ios' ? 40 : StatusBar.currentHeight,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    backgroundColor: '#fff',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  doneButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  doneButtonText: {
    color: '#ff0000',
    fontWeight: 'bold',
    fontSize: 16,
  },
  listContent: {
    paddingVertical: 8,
  },
  companyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    marginHorizontal: 8,
    marginVertical: 4,
    borderRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  activeItem: {
    backgroundColor: '#f7f7f7',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#ff0000',
    zIndex: 999,
  },
  currentCompanyItem: {
    borderLeftWidth: 3,
    borderLeftColor: '#ff0000',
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
  currentLabel: {
    fontSize: 14,
    color: '#777',
  },
  dragHandle: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 8,
  },
  dragHint: {
    fontSize: 10,
    color: '#999',
    marginTop: -5,
  },
  dragHintBolder: {
    fontSize: 11,
    color: '#ff0000',
    fontWeight: 'bold',
    marginTop: -5,
  },
}); 