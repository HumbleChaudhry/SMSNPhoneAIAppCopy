import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, Dimensions, FlatList } from 'react-native';
import { Text } from 'react-native-paper';
import { MessageSquareText } from 'lucide-react-native';

// Get screen dimensions
const { width } = Dimensions.get('window');

// Define carousel item type
export type CarouselItemType = {
  id: string;
  title: string;
  description: string;
  icon: string;
};

// Define component props
interface OnboardingCarouselProps {
  items: CarouselItemType[];
  autoSlideInterval?: number;
}

export const OnboardingCarousel: React.FC<OnboardingCarouselProps> = ({ 
  items, 
  autoSlideInterval = 5000 
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Function to move to the next slide automatically
  const autoSlide = () => {
    if (activeIndex === items.length - 1) {
      setActiveIndex(0);
      flatListRef.current?.scrollToIndex({ index: 0, animated: true });
    } else {
      setActiveIndex(activeIndex + 1);
      flatListRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
    }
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

  const renderItem = ({ item }: { item: CarouselItemType }) => (
    <View style={styles.carouselItem}>
      <View style={styles.iconContainer}>
        {/* Using the MessageSquareText icon from lucide-react-native as a placeholder */}
        <MessageSquareText color="#8F0B0B" size={80} />
      </View>
      <Text style={styles.carouselTitle}>{item.title}</Text>
      <Text style={styles.carouselDescription}>{item.description}</Text>
    </View>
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
        keyExtractor={item => item.id}
        onMomentumScrollEnd={(event) => {
          const newIndex = Math.round(event.nativeEvent.contentOffset.x / width);
          setActiveIndex(newIndex);
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = setInterval(autoSlide, autoSlideInterval);
          }
        }}
      />

      <View style={styles.indicatorContainer}>
        {items.map((_, index) => (
          <View
            key={index}
            style={[
              styles.indicator,
              index === activeIndex ? styles.activeIndicator : {}
            ]}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  carouselItem: {
    width: width - 40, // Account for padding
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  iconContainer: {
    marginBottom: 30,
    backgroundColor: 'rgba(143, 11, 11, 0.1)',
    borderRadius: 100,
    padding: 20,
  },
  carouselTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 12,
  },
  carouselDescription: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
  indicatorContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 30,
  },
  indicator: {
    height: 8,
    width: 8,
    borderRadius: 4,
    backgroundColor: '#ddd',
    marginHorizontal: 4,
  },
  activeIndicator: {
    backgroundColor: '#8F0B0B',
    width: 16,
  },
});

// Add default export
export default OnboardingCarousel; 