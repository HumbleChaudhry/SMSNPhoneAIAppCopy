import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons, Feather, FontAwesome5 } from '@expo/vector-icons';

// Football/soccer icon
export const FootballIcon = () => (
  <View style={[styles.bubble, { backgroundColor: '#FF5A5A' }]}>
    <FontAwesome5 name="futbol" size={22} color="white" />
  </View>
);

// Chat bubble with message icon
export const ChatBubbleIcon = () => (
  <View style={[styles.bubble, { backgroundColor: '#555555' }]}>
    <Ionicons name="chatbubble-outline" size={22} color="white" />
  </View>
);

// Skull icon
export const SkullIcon = () => (
  <View style={[styles.bubble, { backgroundColor: '#555555' }]}>
    <FontAwesome5 name="skull" size={22} color="white" />
  </View>
);

// Globe/Earth icon
export const GlobeIcon = () => (
  <View style={[styles.bubble, { backgroundColor: '#5297FF' }]}>
    <Feather name="globe" size={22} color="white" />
  </View>
);

// Infinity icon
export const InfinityIcon = () => (
  <View style={[styles.bubble, { backgroundColor: 'white' }]}>
    <MaterialCommunityIcons name="infinity" size={28} color="black" />
  </View>
);

// Phone icon
export const PhoneIcon = () => (
  <View style={[styles.bubble, { backgroundColor: 'white' }]}>
    <Feather name="phone" size={22} color="black" />
  </View>
);

// Message icon
export const MessageIcon = () => (
  <View style={[styles.bubble, { backgroundColor: 'white' }]}>
    <Feather name="message-circle" size={22} color="black" />
  </View>
);

// Money/Dollar icon
export const MoneyIcon = () => (
  <View style={[styles.bubble, { backgroundColor: '#FFD700' }]}>
    <FontAwesome5 name="dollar-sign" size={22} color="white" />
  </View>
);

const styles = StyleSheet.create({
  bubble: {
    width: '100%',
    height: '100%',
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
  }
}); 