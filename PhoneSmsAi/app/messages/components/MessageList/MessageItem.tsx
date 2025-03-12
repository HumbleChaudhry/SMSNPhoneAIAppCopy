import React, { useRef, useEffect, useCallback } from 'react';
import { Animated, View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { formatDistanceToNow } from 'date-fns';
import { ChatMessage } from '../../types';
import { styles as baseStyles } from './styles';
import { MESSAGE_COLORS } from '../../constants';

interface MessageItemProps {
  item: ChatMessage;
  index: number;
  onRetry: (message: ChatMessage) => void;
  messageRefs: { [key: string]: any };
  messageAnimation: Animated.Value;
  incomingAnimation: Animated.Value;
}

const MessageItem = React.memo<MessageItemProps>(({
  item,
  index,
  onRetry,
  messageRefs,
  messageAnimation,
  incomingAnimation,
}) => {
  const isOutbound = item.direction === 'outbound';
  const isNew = false; // We'll handle this through props if needed
  const opacity = useRef(new Animated.Value(1)).current;

  const bubbleColor = isOutbound ? MESSAGE_COLORS.outbound.bubble : MESSAGE_COLORS.inbound.bubble;
  const textColor = isOutbound ? MESSAGE_COLORS.outbound.text : MESSAGE_COLORS.inbound.text;

  const flash = useCallback(() => {
    Animated.sequence([
      Animated.timing(opacity, {
        toValue: 0.4,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity]);

  useEffect(() => {
    messageRefs.current[item.id] = { flash };
    return () => {
      delete messageRefs.current[item.id];
    };
  }, [item.id, flash]);

  const animatedStyle = {
    transform: [{
      scale: isNew 
        ? (isOutbound ? messageAnimation : incomingAnimation).interpolate({
            inputRange: [0, 1],
            outputRange: [0.95, 1],
          })
        : 1,
    }],
    opacity: isNew 
      ? (isOutbound ? messageAnimation : incomingAnimation).interpolate({
          inputRange: [0, 1],
          outputRange: [0.5, 1],
        })
      : opacity,
  };

  return (
    <Animated.View
      style={[
        baseStyles.messageWrapper,
        isOutbound ? baseStyles.sentWrapper : baseStyles.receivedWrapper,
        animatedStyle,
      ]}
    >
      <View style={[
        baseStyles.messageBubble,
        isOutbound ? baseStyles.sentBubble : baseStyles.receivedBubble,
        { backgroundColor: bubbleColor },
      ]}>
        <Text style={[baseStyles.messageText, { color: textColor }]}>
          {item.body}
        </Text>
      </View>
      <Text style={baseStyles.timestamp}>
        {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
      </Text>
      {item.status === 'failed' && (
        <View style={baseStyles.errorContainer}>
          <Text style={baseStyles.errorText}>Failed to send</Text>
          <TouchableOpacity 
            style={additionalStyles.retryButton}
            onPress={() => onRetry(item)}
          >
            <Text style={baseStyles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );
});

export default MessageItem; 

// Use a different name for our additional styles to avoid conflict
const additionalStyles = StyleSheet.create({
  statusIcon: {
    color: '#8F0B0B',
  },
  retryButton: {
    padding: 4,
    backgroundColor: '#8F0B0B',
  },
}); 