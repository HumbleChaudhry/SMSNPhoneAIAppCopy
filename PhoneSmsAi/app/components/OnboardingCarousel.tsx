import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, Dimensions, FlatList, TouchableOpacity, Platform } from 'react-native';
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
  backgroundColor?: string;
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
  
  // Function to move to a specific slide
  const goToSlide = (index: number) => {
    if (flatListRef.current) {
      flatListRef.current.scrollToOffset({ 
        offset: index * width, 
        animated: true 
      });
      setActiveIndex(index);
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

  const renderItem = ({ item }: { item: CarouselItemType }) => {
    // Determine if this is a dark background slide to adjust text color
    const isDarkSlide = item.backgroundColor === '#000000' || item.backgroundColor === 'black';
    const textColor = isDarkSlide ? '#FFFFFF' : '#333333';
    const descriptionColor = isDarkSlide ? '#EEEEEE' : '#666666';
    
    return (
      <View style={[
        styles.carouselItemOuter, 
        item.backgroundColor ? { backgroundColor: item.backgroundColor } : {}
      ]}>
        <View style={styles.carouselItem}>
          {/* ClientComm Logo */}
          <View style={styles.logoContainer}>
            <MessageSquareText color="#8F0B0B" size={36} />
            <Text style={[styles.logoText, isDarkSlide && { color: '#FFFFFF' }]}>
              Client<Text style={styles.commText}>Comm</Text>
            </Text>
          </View>
          
          <View style={styles.iconContainer}>
            <MessageSquareText color="#8F0B0B" size={80} />
          </View>
          <Text style={[styles.carouselTitle, { color: textColor }]} numberOfLines={2} ellipsizeMode="tail">
            {item.title}
          </Text>
          <Text style={[styles.carouselDescription, { color: descriptionColor }]} numberOfLines={4} ellipsizeMode="tail">
            {item.description}
          </Text>
        </View>
      </View>
    );
  };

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
        snapToInterval={width}
        snapToAlignment="center"
        decelerationRate="fast"
        scrollEventThrottle={16}
        getItemLayout={getItemLayout}
        onMomentumScrollEnd={(event) => {
          const slideIndex = Math.round(event.nativeEvent.contentOffset.x / width);
          setActiveIndex(slideIndex);
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = setInterval(autoSlide, autoSlideInterval);
          }
        }}
        bounces={false}
        scrollEnabled={true}
        initialNumToRender={1}
        maxToRenderPerBatch={1}
        windowSize={1}
        removeClippedSubviews={true}
        contentContainerStyle={styles.listContainer}
      />

      <View style={styles.indicatorContainer}>
        {items.map((_, index) => (
          <TouchableOpacity 
            key={index} 
            style={[
              styles.indicator,
              index === activeIndex ? styles.activeIndicator : {}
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
    alignItems: 'center',
  },
  listContainer: {
    alignItems: 'center',
  },
  carouselItemOuter: {
    width,
    alignItems: 'center',
    justifyContent: 'center',
  },
  carouselItem: {
    width: width - 60,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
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
  iconContainer: {
    marginBottom: 40,
    backgroundColor: 'rgba(143, 11, 11, 0.1)',
    borderRadius: 100,
    padding: 20,
    alignSelf: 'center',
  },
  carouselTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
    alignSelf: 'center',
  },
  carouselDescription: {
    fontSize: 18,
    textAlign: 'center',
    lineHeight: 28,
    width: '100%',
    alignSelf: 'center',
  },
  indicatorContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 40,
    alignSelf: 'center',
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
  },
});

// Add default export
export default OnboardingCarousel; 