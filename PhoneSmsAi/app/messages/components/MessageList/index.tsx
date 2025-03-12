import React, { useRef } from 'react';
import { FlatList, View } from 'react-native';
import { ChatMessage } from '../../types';
import { MessageItem } from './MessageItem';
import { styles } from './styles';

interface MessageListProps {
  messages: ChatMessage[];
  onRetry: (message: ChatMessage) => void;
  messageRefs: { [key: string]: any };
  messageAnimation: any;
  incomingAnimation: any;
}

const MessageList: React.FC<MessageListProps> = ({
  messages,
  onRetry,
  messageRefs,
  messageAnimation,
  incomingAnimation,
}) => {
  const flatListRef = useRef<FlatList<ChatMessage>>(null);

  return (
    <FlatList
      ref={flatListRef}
      data={messages}
      keyExtractor={(item) => item.id}
      renderItem={(props) => (
        <MessageItem
          {...props}
          onRetry={onRetry}
          messageRefs={messageRefs}
          messageAnimation={messageAnimation}
          incomingAnimation={incomingAnimation}
        />
      )}
      style={styles.messageList}
      contentContainerStyle={styles.messageListContent}
      maintainVisibleContentPosition={{
        minIndexForVisible: 0,
        autoscrollToTopThreshold: 10,
      }}
      initialNumToRender={20}
      maxToRenderPerBatch={10}
      windowSize={10}
    />
  );
};

export default MessageList; 