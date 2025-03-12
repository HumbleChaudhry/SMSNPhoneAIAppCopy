import React from 'react';
import { View, Dimensions, Image } from 'react-native';
import { Modal, Portal, IconButton, Text } from 'react-native-paper';
import { PinchGestureHandler, State } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedGestureHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { styles } from './styles';
import { Attachment } from '../../types/index';

interface ImageViewerProps {
  visible: boolean;
  onDismiss: () => void;
  images: Attachment[];
  initialIndex: number;
  onIndexChange: (index: number) => void;
}

const ImageViewer: React.FC<ImageViewerProps> = ({
  visible,
  onDismiss,
  images,
  initialIndex,
  onIndexChange,
}) => {
  const scale = useSharedValue(1);

  const pinchHandler = useAnimatedGestureHandler({
    onActive: (event) => {
      scale.value = event.scale;
    },
    onEnd: () => {
      scale.value = 1;
    },
  });

  const imageStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        contentContainerStyle={styles.modal}
      >
        <View style={styles.header}>
          <IconButton 
            icon="close" 
            iconColor="white" 
            onPress={onDismiss}
          />
          <Text style={styles.title}>
            {initialIndex + 1} of {images.length}
          </Text>
          <View style={{ width: 48 }} />
        </View>

        <PinchGestureHandler
          onGestureEvent={pinchHandler}
        >
          <Animated.View style={[styles.imageContainer, imageStyle]}>
            <Image
              source={{ uri: images[initialIndex]?.url || '' }}
              style={styles.image}
              resizeMode="contain"
            />
          </Animated.View>
        </PinchGestureHandler>
      </Modal>
    </Portal>
  );
};

export default ImageViewer; 