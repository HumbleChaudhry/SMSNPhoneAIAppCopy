import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  FlatList,
  TouchableOpacity,
  Pressable,
  Platform,
} from 'react-native';
import { Text } from 'react-native-paper';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSequence,
  Easing,
  withRepeat,
} from 'react-native-reanimated';
import { MessageSquareText } from 'lucide-react-native';

// Get screen dimensions
const { width, height } = Dimensions.get('window');

// Define carousel item type with background color and icons
export type AnimatedCarouselItemType = {
  id: string;
  title: string;
  description: string;
  backgroundColor: string;
  icons: Array<{
    icon: any;
    position: { top: number; left: number };
    size: number;
    delay: number;
  }>;
};

// Define props for the AnimatedIcon component
interface AnimatedIconProps {
  icon: any;
  position: { top: number; left: number };
  size: number;
  delay: number;
  active: boolean;
}

// Separate component for animated icons
const AnimatedIcon = ({
  icon,
  position,
  size,
  delay,
  active,
}: AnimatedIconProps) => {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.3);
  const translateY = useSharedValue(20);

  const bubbleStyle = useAnimatedStyle(() => {
    return {
      opacity: opacity.value,
      transform: [{ translateY: translateY.value }, { scale: scale.value }],
      position: 'absolute',
      top: position.top,
      left: position.left,
    };
  });

  useEffect(() => {
    if (active) {
      opacity.value = withDelay(
        delay,
        withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) })
      );

      scale.value = withDelay(
        delay,
        withTiming(1, { duration: 800, easing: Easing.elastic(1.5) })
      );

      translateY.value = withDelay(
        delay,
        withTiming(0, { duration: 600, easing: Easing.out(Easing.cubic) })
      );

      // Add a subtle floating animation after the icon appears
      setTimeout(() => {
        translateY.value = withRepeat(
          withSequence(
            withTiming(-5, {
              duration: 1500,
              easing: Easing.inOut(Easing.sin),
            }),
            withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.sin) })
          ),
          -1, // Infinite repeat
          true // Reverse
        );
      }, delay + 800);
    } else {
      // Reset animations when slide is not active
      opacity.value = 0;
      scale.value = 0.3;
      translateY.value = 20;
    }
  }, [active, delay]);

  return (
    <Animated.View style={bubbleStyle}>
      <View
        style={[
          styles.iconBubble,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
      >
        {icon}
      </View>
    </Animated.View>
  );
};

// Separate component for carousel items
const CarouselItem = ({
  item,
  index,
  activeIndex,
}: {
  item: AnimatedCarouselItemType;
  index: number;
  activeIndex: number;
}) => {
  const titleOpacity = useSharedValue(0);
  const titleTranslateY = useSharedValue(20);

  const descriptionOpacity = useSharedValue(0);
  const descriptionTranslateY = useSharedValue(20);

  const titleStyle = useAnimatedStyle(() => {
    return {
      opacity: titleOpacity.value,
      transform: [{ translateY: titleTranslateY.value }],
    };
  });

  const descriptionStyle = useAnimatedStyle(() => {
    return {
      opacity: descriptionOpacity.value,
      transform: [{ translateY: descriptionTranslateY.value }],
    };
  });

  // Handle item animations
  useEffect(() => {
    if (activeIndex === index) {
      // Animate title
      titleOpacity.value = withDelay(100, withTiming(1, { duration: 600 }));
      titleTranslateY.value = withDelay(100, withTiming(0, { duration: 600 }));

      // Animate description
      descriptionOpacity.value = withDelay(
        300,
        withTiming(1, { duration: 600 })
      );
      descriptionTranslateY.value = withDelay(
        300,
        withTiming(0, { duration: 600 })
      );
    } else {
      // Reset animations
      titleOpacity.value = 0;
      titleTranslateY.value = 20;
      descriptionOpacity.value = 0;
      descriptionTranslateY.value = 20;
    }
  }, [activeIndex, index]);

  const isActive = activeIndex === index;

  // Determine if this is a dark background slide to adjust text color
  const isDarkSlide =
    item.backgroundColor === '#000000' || item.backgroundColor === 'black';
  const textColor = isDarkSlide ? '#FFFFFF' : '#333333';
  const descriptionColor = isDarkSlide ? '#EEEEEE' : '#666666';

  return (
    <View
      style={[
        styles.carouselItemOuter,
        { backgroundColor: item.backgroundColor },
      ]}
    >
      <View style={styles.carouselItem}>
        {/* ClientComm Logo */}
        <View style={styles.logoContainer}>
          <MessageSquareText color="#8F0B0B" size={36} />
          <Text style={[styles.logoText, isDarkSlide && { color: '#FFFFFF' }]}>
            Client<Text style={styles.commText}>Comm</Text>
          </Text>
        </View>

        {/* Render animated icons/bubbles */}
        {item.icons.map((iconConfig, iconIndex) => (
          <AnimatedIcon
            key={`icon-${index}-${iconIndex}`}
            icon={iconConfig.icon}
            position={iconConfig.position}
            size={iconConfig.size}
            delay={iconConfig.delay}
            active={isActive}
          />
        ))}

        {/* Text content with animations */}
        <View style={styles.textContainer}>
          <Animated.View style={titleStyle}>
            <Text style={[styles.carouselTitle, { color: textColor }]}>
              {item.title}
            </Text>
          </Animated.View>

          <Animated.View style={descriptionStyle}>
            <Text
              style={[styles.carouselDescription, { color: descriptionColor }]}
            >
              {item.description}
            </Text>
          </Animated.View>
        </View>
      </View>
    </View>
  );
};

// Define component props
interface AnimatedOnboardingCarouselProps {
  items: AnimatedCarouselItemType[];
  autoSlideInterval?: number;
  onCompleted?: () => void;
}

export const AnimatedOnboardingCarousel: React.FC<
  AnimatedOnboardingCarouselProps
> = ({ items, autoSlideInterval = 5000, onCompleted }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const animationCompleted = useRef(false);

  // Function to move to a specific slide
  const goToSlide = (index: number) => {
    if (flatListRef.current) {
      flatListRef.current.scrollToOffset({
        offset: index * width,
        animated: true,
      });
      setActiveIndex(index);

      // If we've reached the last slide and it hasn't been marked as completed
      if (index === items.length - 1 && !animationCompleted.current) {
        animationCompleted.current = true;
        onCompleted?.();
      }
    }

    // Reset timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = setInterval(autoSlide, autoSlideInterval);
    }
  };

  // Function to move to the next slide automatically
  const autoSlide = () => {
    const nextIndex = activeIndex === items.length - 1 ? 0 : activeIndex + 1;
    goToSlide(nextIndex);
  };

  // Setup auto-sliding
  useEffect(() => {
    timerRef.current = setInterval(autoSlide, autoSlideInterval);
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [activeIndex, autoSlideInterval]);

  // Function to get item layout for better scroll positioning
  const getItemLayout = (_: any, index: number) => ({
    length: width,
    offset: width * index,
    index,
  });

  // Handle slide press
  const handleSlidePress = (index: number) => {
    const nextIndex = index === items.length - 1 ? 0 : index + 1;
    goToSlide(nextIndex);
  };

  const renderItem = ({
    item,
    index,
  }: {
    item: AnimatedCarouselItemType;
    index: number;
  }) => (
    <Pressable style={{ width }} onPress={() => handleSlidePress(index)}>
      <CarouselItem item={item} index={index} activeIndex={activeIndex} />
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatListRef}
        data={items}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        snapToInterval={width}
        snapToAlignment="center"
        decelerationRate="fast"
        scrollEventThrottle={16}
        getItemLayout={getItemLayout}
        onMomentumScrollEnd={(event) => {
          const slideIndex = Math.round(
            event.nativeEvent.contentOffset.x / width
          );
          setActiveIndex(slideIndex);
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = setInterval(autoSlide, autoSlideInterval);
          }
        }}
        bounces={false}
        scrollEnabled={true}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        windowSize={3}
        removeClippedSubviews={true}
        contentContainerStyle={styles.listContainer}
      />

      <View style={styles.indicatorContainer}>
        {items.map((_, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.indicator,
              index === activeIndex ? styles.activeIndicator : {},
            ]}
            onPress={() => goToSlide(index)}
            activeOpacity={0.7}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    zIndex: 1,
  },
  listContainer: {
    alignItems: 'center',
  },
  carouselItemOuter: {
    width,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  carouselItem: {
    width: width,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    position: 'relative',
  },
  textContainer: {
    position: 'absolute',
    width: '100%',
    paddingHorizontal: 30,
    alignItems: 'center',
    bottom: 280,
    maxHeight: height * 0.4,
  },
  iconBubble: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  carouselTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  carouselDescription: {
    fontSize: 18,
    color: 'white',
    textAlign: 'center',
    lineHeight: 24,
    width: '100%',
    paddingHorizontal: 5,
  },
  indicatorContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    position: 'absolute',
    bottom: 200,
    alignSelf: 'center',
    zIndex: 10,
  },
  indicator: {
    height: 8,
    width: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    marginHorizontal: 4,
  },
  activeIndicator: {
    backgroundColor: 'white',
    width: 16, // Make active dot wider
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    alignSelf: 'center',
    zIndex: 10,
  },
  logoText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 8,
  },
  commText: {
    color: '#8F0B0B',
    fontWeight: 'bold',
  },
});

export default AnimatedOnboardingCarousel;
