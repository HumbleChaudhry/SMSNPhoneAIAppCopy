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
  interpolate,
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
    item.backgroundColor === '#000000' ||
    item.backgroundColor === 'black' ||
    item.backgroundColor === '#8E44AD' || // Purple - slide 3
    item.backgroundColor === '#34495E'; // Dark blue - slide 5

  const textColor = isDarkSlide ? '#FFFFFF' : '#333333';
  const descriptionColor = isDarkSlide ? '#FFFFFF' : '#666666';

  return (
    <View
      style={[
        styles.carouselItemOuter,
        { backgroundColor: item.backgroundColor },
      ]}
    >
      <View style={styles.carouselItem}>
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

// Indicator progress component
interface ProgressIndicatorProps {
  isActive: boolean;
  index: number;
  activeIndex: number;
  previousIndex: number;
  totalSlides: number;
  autoSlideInterval: number;
  onPress: () => void;
}

const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({
  isActive,
  index,
  activeIndex,
  previousIndex,
  totalSlides,
  autoSlideInterval,
  onPress,
}) => {
  const progressWidth = useSharedValue(0);

  // Reset and start the progress animation when a slide becomes active
  useEffect(() => {
    // Handle the specific case when going from last slide to first slide
    const isLastToFirstTransition =
      activeIndex === 0 && previousIndex === totalSlides - 1;

    if (isActive) {
      // Reset progress
      progressWidth.value = 0;

      // Slight delay to ensure animation timing looks natural
      setTimeout(() => {
        // Start the progress animation over the autoSlideInterval duration
        progressWidth.value = withTiming(1, {
          duration: autoSlideInterval - 50, // Slightly shorter than interval for visual smoothness
          easing: Easing.linear,
        });
      }, 10);
    } else if (isLastToFirstTransition) {
      // When going from last to first slide
      if (index === totalSlides - 1) {
        // The last indicator should reset
        progressWidth.value = withTiming(0, { duration: 300 });
      } else if (index < activeIndex) {
        // Indicators before current should be filled
        progressWidth.value = withTiming(1, { duration: 300 });
      } else {
        // All other indicators should be empty
        progressWidth.value = withTiming(0, { duration: 300 });
      }
    } else if (index < activeIndex) {
      // If this indicator is before the active one, it should be filled
      progressWidth.value = withTiming(1, { duration: 300 });
    } else {
      // Reset progress for future slides
      progressWidth.value = withTiming(0, { duration: 300 });
    }
  }, [isActive, activeIndex, previousIndex, index, totalSlides]);

  // Style for the progress fill
  const progressStyle = useAnimatedStyle(() => {
    return {
      width: `${progressWidth.value * 100}%`,
      height: '100%',
      backgroundColor: 'white',
      borderRadius: 2,
    };
  });

  return (
    <TouchableOpacity
      style={[styles.indicator, isActive && styles.activeIndicator]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Animated.View style={progressStyle} />
    </TouchableOpacity>
  );
};

// Define component props
interface AnimatedOnboardingCarouselProps {
  items: AnimatedCarouselItemType[];
  autoSlideInterval?: number;
  onCompleted?: () => void;
  onSlideChange?: (index: number) => void;
}

export const AnimatedOnboardingCarousel: React.FC<
  AnimatedOnboardingCarouselProps
> = ({ items, autoSlideInterval = 5000, onCompleted, onSlideChange }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [previousIndex, setPreviousIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const animationCompleted = useRef(false);

  // Determine the logo color based on current slide
  const isDarkSlide =
    items[activeIndex].backgroundColor === '#000000' ||
    items[activeIndex].backgroundColor === 'black' ||
    items[activeIndex].backgroundColor === '#8E44AD' || // Purple - slide 3
    items[activeIndex].backgroundColor === '#34495E'; // Dark blue - slide 5

  const logoClientColor = isDarkSlide ? '#FFFFFF' : '#333';

  // Function to move to a specific slide
  const goToSlide = (index: number) => {
    // Keep track of the previous index for slide transitions
    setPreviousIndex(activeIndex);

    if (flatListRef.current) {
      flatListRef.current.scrollToOffset({
        offset: index * width,
        animated: true,
      });
      setActiveIndex(index);

      // Call the onSlideChange callback
      onSlideChange?.(index);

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
    // Clear existing timer if any
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    // Set a new timer for auto-sliding
    timerRef.current = setInterval(autoSlide, autoSlideInterval);

    // Clean up on unmount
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
      {/* Fixed logo that stays in position but changes color based on slide */}
      <View style={styles.logoContainer}>
        <MessageSquareText color="#8F0B0B" size={36} />
        <Text style={[styles.logoText, { color: logoClientColor }]}>
          Client<Text style={styles.commText}>Comm</Text>
        </Text>
      </View>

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

          // Call the onSlideChange callback when user manually scrolls
          onSlideChange?.(slideIndex);

          // Reset the auto-slide timer whenever the user manually changes slides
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
          <ProgressIndicator
            key={`indicator-${index}`}
            isActive={index === activeIndex}
            index={index}
            activeIndex={activeIndex}
            previousIndex={previousIndex}
            totalSlides={items.length}
            autoSlideInterval={autoSlideInterval}
            onPress={() => goToSlide(index)}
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
    bottom: 250,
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
    paddingHorizontal: 15,
  },
  indicatorContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    position: 'absolute',
    bottom: 200,
    left: 30,
    right: 30,
    width: width - 60, // Full screen width minus padding
    alignSelf: 'center',
    zIndex: 50,
  },
  indicator: {
    height: 4, // Very skinny
    width: '18%', // A reasonable percentage that works for 5 items with margins
    marginHorizontal: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
    overflow: 'hidden',
    position: 'relative',
  },
  activeIndicator: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    alignSelf: 'center',
    zIndex: 100,
    elevation: 5,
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
