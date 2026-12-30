import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';

const DURATION = 450;

export function AnimatedSplashOverlay() {
  const [visible, setVisible] = useState(true);
  const [readyToFade, setReadyToFade] = useState(false);
  const [opacity] = useState(() => new Animated.Value(1));
  const didHideRef = useRef(false);

  const handleLayout = useCallback(() => {
    if (didHideRef.current) return;
    didHideRef.current = true;
    SplashScreen.hideAsync()
      .catch(() => {})
      .finally(() => {
        setReadyToFade(true);
      });
  }, []);

  useEffect(() => {
    if (!readyToFade) return;
    const animation = Animated.timing(opacity, {
      toValue: 0,
      duration: DURATION,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished) setVisible(false);
    });
    return () => animation.stop();
  }, [readyToFade, opacity]);

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="none"
      onLayout={handleLayout}
      style={[styles.splashOverlay, { opacity }]}>
      <Image style={styles.image} source={require('@/assets/images/splash-icon.png')} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  image: {
    width: 96,
    height: 96,
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#5B4A3E',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
});
