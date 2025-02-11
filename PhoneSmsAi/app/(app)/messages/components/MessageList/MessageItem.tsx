import React, { useRef, useEffect, useCallback } from 'react';
import { Animated, View, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import { formatDistanceToNow } from 'date-fns';
import { ChatMessage } from '../../types';
import { styles } from './styles';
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
        styles.messageWrapper,
        isOutbound ? styles.sentWrapper : styles.receivedWrapper,
        animatedStyle,
      ]}
    >
      <View style={[
        styles.messageBubble,
        isOutbound ? styles.sentBubble : styles.receivedBubble,
        { backgroundColor: bubbleColor },
      ]}>
        <Text style={[styles.messageText, { color: textColor }]}>
          {item.body}
        </Text>
      </View>
      <Text style={styles.timestamp}>
        {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
      </Text>
      {item.status === 'failed' && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Failed to send</Text>
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={() => onRetry(item)}
          >
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );
});

export default MessageItem; 