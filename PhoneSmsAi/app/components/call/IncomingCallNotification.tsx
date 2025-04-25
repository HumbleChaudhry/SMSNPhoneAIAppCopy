import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Image,
  Vibration,
  Animated,
  Easing,
} from 'react-native';
import { IconButton } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallStore } from '../../../src/stores/CallStore';
import { formatPhoneNumber } from '../../../utils/phoneFormatter';
import { Audio } from 'expo-av';

export default function IncomingCallNotification() {
  const { incomingCall, acceptIncomingCall, rejectIncomingCall } =
    useCallStore();
  const [sound, setSound] = React.useState<Audio.Sound | null>(null);
  const translateY = React.useRef(new Animated.Value(-200)).current;

  // Log when the component renders with a new incoming call
  useEffect(() => {
    if (incomingCall) {
      console.log('IncomingCallNotification: Received incoming call', {
        callSid: incomingCall.callSid,
        fromNumber: incomingCall.fromNumber,
        timestamp: new Date(incomingCall.timestamp).toLocaleTimeString(),
        hasContactInfo: !!incomingCall.contactInfo,
      });
    }
  }, [incomingCall?.callSid]);

  // Play ringtone when there's an incoming call
  useEffect(() => {
    async function playRingtone() {
      try {
        console.log('IncomingCallNotification: Attempting to play ringtone');
        const { sound } = await Audio.Sound.createAsync(
          require('../../../assets/sounds/ringtone.mp3'),
          { isLooping: true, shouldPlay: true, volume: 1.0 }
        );
        console.log('IncomingCallNotification: Ringtone playing');
        setSound(sound);
      } catch (error) {
        console.error('Error playing ringtone:', error);
      }
    }

    if (incomingCall) {
      console.log('IncomingCallNotification: Showing notification');

      // Start vibration pattern
      if (Platform.OS === 'android' || Platform.OS === 'ios') {
        Vibration.vibrate([500, 1000, 500, 1000], true);
        console.log('IncomingCallNotification: Started vibration');
      }

      // Play ringtone
      playRingtone();

      // Animate the notification in
      Animated.timing(translateY, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
        easing: Easing.out(Easing.back(1.5)),
      }).start(() => {
        console.log('IncomingCallNotification: Animation completed');
      });
    } else {
      console.log('IncomingCallNotification: Hiding notification');

      // Stop vibration
      Vibration.cancel();

      // Stop ringtone
      if (sound) {
        sound
          .stopAsync()
          .then(() => console.log('IncomingCallNotification: Stopped ringtone'))
          .catch((err) => console.error('Error stopping ringtone:', err));
      }

      // Animate the notification out
      Animated.timing(translateY, {
        toValue: -200,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }

    // Cleanup
    return () => {
      console.log('IncomingCallNotification: Cleanup');
      Vibration.cancel();
      if (sound) {
        sound
          .unloadAsync()
          .catch((err) => console.error('Error unloading sound:', err));
      }
    };
  }, [incomingCall, sound]);

  if (!incomingCall) return null;

  const getContactInitials = () => {
    const { contactInfo } = incomingCall;
    if (contactInfo?.name) {
      const nameParts = contactInfo.name.split(' ');
      if (nameParts.length >= 2) {
        return `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase();
      }
      return contactInfo.name.substring(0, 2).toUpperCase();
    }
    return incomingCall.fromNumber.slice(-2);
  };

  const getDisplayName = () => {
    const { contactInfo } = incomingCall;
    if (contactInfo?.name) {
      return contactInfo.name;
    }
    return formatPhoneNumber(incomingCall.fromNumber);
  };

  const handleAccept = async () => {
    console.log('IncomingCallNotification: Call accepted');

    // Stop vibration and sound
    Vibration.cancel();
    if (sound) {
      await sound.stopAsync();
    }

    // Accept the call
    acceptIncomingCall();
  };

  const handleReject = async () => {
    console.log('IncomingCallNotification: Call rejected');

    // Stop vibration and sound
    Vibration.cancel();
    if (sound) {
      await sound.stopAsync();
    }

    // Reject the call
    rejectIncomingCall();
  };

  return (
    <Animated.View style={[styles.container, { transform: [{ translateY }] }]}>
      <LinearGradient colors={['#8f0b0b', '#600808']} style={styles.content}>
        {incomingCall.contactInfo?.avatar_url ? (
          <Image
            source={{ uri: incomingCall.contactInfo.avatar_url }}
            style={styles.avatar}
            onError={() => {}}
          />
        ) : (
          <View style={styles.avatarFallback}>
            <Text style={styles.avatarText}>{getContactInitials()}</Text>
          </View>
        )}

        <View style={styles.callInfo}>
          <Text style={styles.callerName}>{getDisplayName()}</Text>
          <Text style={styles.callType}>Incoming Call</Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity style={styles.rejectButton} onPress={handleReject}>
            <IconButton icon="phone-hangup" size={28} iconColor="#ffffff" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.acceptButton} onPress={handleAccept}>
            <IconButton icon="phone" size={28} iconColor="#ffffff" />
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 16,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  avatarFallback: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  callInfo: {
    flex: 1,
  },
  callerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  callType: {
    fontSize: 14,
    color: '#f0f0f0',
  },
  actions: {
    flexDirection: 'row',
    marginLeft: 'auto',
  },
  rejectButton: {
    backgroundColor: 'rgba(255, 0, 0, 0.5)',
    borderRadius: 30,
    marginRight: 8,
  },
  acceptButton: {
    backgroundColor: 'rgba(0, 200, 0, 0.5)',
    borderRadius: 30,
  },
});
