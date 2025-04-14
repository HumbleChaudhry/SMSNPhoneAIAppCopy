import React from 'react';
import { View, StyleSheet } from 'react-native';
import {
  Ionicons,
  MaterialCommunityIcons,
  Feather,
  FontAwesome5,
  AntDesign,
  SimpleLineIcons,
  MaterialIcons,
} from '@expo/vector-icons';

// Football/soccer icon
export const FootballIcon = () => (
  <View style={[styles.bubble, { backgroundColor: '#FF5A5A' }]}>
    <FontAwesome5 name="futbol" size={22} color="white" />
  </View>
);

// Chat bubble icon
export const ChatBubbleIcon = () => (
  <View style={[styles.bubble, { backgroundColor: '#8F0B0B' }]}>
    <MaterialCommunityIcons name="message-text" size={22} color="white" />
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

// New icons for app features

// Client Management Icon
export const ClientsIcon = () => (
  <View style={[styles.bubble, { backgroundColor: '#4A90E2' }]}>
    <MaterialIcons name="people" size={22} color="white" />
  </View>
);

// Multiple Companies Icon
export const CompaniesIcon = () => (
  <View style={[styles.bubble, { backgroundColor: '#50C878' }]}>
    <MaterialIcons name="business" size={22} color="white" />
  </View>
);

// AI Messaging Icon
export const AIIcon = () => (
  <View style={[styles.bubble, { backgroundColor: '#8E44AD' }]}>
    <MaterialCommunityIcons name="robot" size={22} color="white" />
  </View>
);

// Scheduling Icon
export const ScheduleIcon = () => (
  <View style={[styles.bubble, { backgroundColor: '#FF7F50' }]}>
    <MaterialIcons name="event" size={22} color="white" />
  </View>
);

// Generators/Automation Icon
export const AutomationIcon = () => (
  <View style={[styles.bubble, { backgroundColor: '#34495E' }]}>
    <MaterialCommunityIcons name="lightning-bolt" size={22} color="white" />
  </View>
);

// Notification/Reminder Icon
export const ReminderIcon = () => (
  <View style={[styles.bubble, { backgroundColor: '#E74C3C' }]}>
    <MaterialIcons name="notifications-active" size={22} color="white" />
  </View>
);

const styles = StyleSheet.create({
  bubble: {
    width: '100%',
    height: '100%',
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
