import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  messageList: {
    flex: 1,
  },
  messageListContent: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 40,
  },
  messageWrapper: {
    marginVertical: 4,
    maxWidth: '80%',
    transform: [{ scale: 1 }],
  },
  sentWrapper: {
    alignSelf: 'flex-end',
    marginLeft: '15%',
  },
  receivedWrapper: {
    alignSelf: 'flex-start',
    marginRight: '15%',
  },
  messageBubble: {
    borderRadius: 20,
    padding: 12,
    maxWidth: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 2,
  },
  sentBubble: {
    borderBottomRightRadius: 4,
  },
  receivedBubble: {
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  timestamp: {
    fontSize: 11,
    opacity: 0.5,
    marginTop: 4,
    marginRight: 4,
  },
  errorContainer: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 12,
    marginRight: 8,
  },
  retryButton: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
});

export default {}; 