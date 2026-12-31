import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Radii, Spacing } from '@/constants/theme';

const DEFAULT_SHEET_HEIGHT = 360;
const DISMISS_DISTANCE = 90;
const DISMISS_VELOCITY = 0.7;
const OPEN_DURATION = 240;
const CLOSE_DURATION = 180;

export type BottomSheetProps = {
  visible: boolean;
  title: string;
  doneLabel?: string;
  backgroundColor: string;
  borderColor: string;
  titleColor?: string;
  handleColor?: string;
  doneVariant?: 'primary' | 'tonal';
  maxHeight?: `${number}%`;
  avoidKeyboard?: boolean;
  onClose: () => void;
  children: ReactNode;
};

/**
 * Shared draggable bottom sheet modal driven by a single Animated `translateY` value:
 * - Backdrop opacity is interpolated from `translateY` so fade and drag stay locked in sync.
 * - Uses `Modal animationType="none"` so the dimmed scrim fades in uniformly from all sides.
 */
export const BottomSheet = memo(function BottomSheet({
  visible,
  title,
  doneLabel,
  backgroundColor,
  borderColor,
  titleColor,
  handleColor,
  doneVariant = 'tonal',
  maxHeight = '72%',
  avoidKeyboard = false,
  onClose,
  children,
}: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const [rendered, setRendered] = useState(visible);
  const [translateY] = useState(() => new Animated.Value(DEFAULT_SHEET_HEIGHT));

  const sheetHeightRef = useRef(DEFAULT_SHEET_HEIGHT);
  const closingRef = useRef(false);
  const dragStartYRef = useRef(0);
  const lastMoveYRef = useRef(0);
  const lastMoveTimeRef = useRef(0);
  const velocityYRef = useRef(0);

  if (visible && !rendered) {
    setRendered(true);
  }

  const backdropOpacity = useMemo(
    () =>
      translateY.interpolate({
        inputRange: [0, DEFAULT_SHEET_HEIGHT],
        outputRange: [1, 0],
        extrapolate: 'clamp',
      }),
    [translateY]
  );

  const animateClose = useCallback(
    (notifyParent: boolean) => {
      if (closingRef.current) return;
      closingRef.current = true;
      const targetOffset = Math.max(sheetHeightRef.current, DEFAULT_SHEET_HEIGHT);

      Animated.timing(translateY, {
        toValue: targetOffset,
        duration: CLOSE_DURATION,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        closingRef.current = false;
        if (!finished) return;
        setRendered(false);
        if (notifyParent) {
          onClose();
        }
      });
    },
    [translateY, onClose]
  );

  const handleRequestClose = useCallback(() => {
    animateClose(true);
  }, [animateClose]);

  useEffect(() => {
    if (visible) {
      closingRef.current = false;
      translateY.setValue(Math.max(sheetHeightRef.current, DEFAULT_SHEET_HEIGHT));
      const anim = Animated.timing(translateY, {
        toValue: 0,
        duration: OPEN_DURATION,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      });
      anim.start();
      return () => anim.stop();
    }
    if (rendered) {
      animateClose(false);
    }
  }, [visible, rendered, translateY, animateClose]);

  const handleSheetLayout = useCallback((e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) sheetHeightRef.current = h;
  }, []);

  const resetDrag = useCallback((e: GestureResponderEvent) => {
    const { pageY, timestamp } = e.nativeEvent;
    dragStartYRef.current = pageY;
    lastMoveYRef.current = pageY;
    lastMoveTimeRef.current = timestamp;
    velocityYRef.current = 0;
  }, []);

  const handleStartCapture = useCallback(
    (e: GestureResponderEvent) => {
      resetDrag(e);
      return false;
    },
    [resetDrag]
  );

  const handleMoveShouldSet = useCallback((e: GestureResponderEvent) => {
    return e.nativeEvent.pageY - dragStartYRef.current > 6;
  }, []);

  const handleDragMove = useCallback(
    (e: GestureResponderEvent) => {
      const { pageY, timestamp } = e.nativeEvent;
      const dt = timestamp - lastMoveTimeRef.current;
      if (dt > 0) {
        velocityYRef.current = (pageY - lastMoveYRef.current) / dt;
      }
      lastMoveYRef.current = pageY;
      lastMoveTimeRef.current = timestamp;
      translateY.setValue(Math.max(0, pageY - dragStartYRef.current));
    },
    [translateY]
  );

  const handleDragRelease = useCallback(
    (e: GestureResponderEvent) => {
      const dy = e.nativeEvent.pageY - dragStartYRef.current;
      if (dy > DISMISS_DISTANCE || velocityYRef.current > DISMISS_VELOCITY) {
        animateClose(true);
        return;
      }
      Animated.spring(translateY, {
        toValue: 0,
        bounciness: 4,
        useNativeDriver: true,
      }).start();
    },
    [animateClose, translateY]
  );

  if (!rendered) {
    return null;
  }

  const sheetBody = (
    <View style={styles.root}>
      {/* Full-screen scrim fades uniformly from all sides, locked to sheet position */}
      <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleRequestClose} />
      </Animated.View>

      <Animated.View
        onLayout={handleSheetLayout}
        style={[
          styles.sheet,
          {
            backgroundColor,
            borderTopColor: borderColor,
            maxHeight,
            paddingBottom: Math.max(insets.bottom, Spacing.gutterLg),
            transform: [{ translateY }],
          },
        ]}>
        <View
          onStartShouldSetResponder={() => true}
          onStartShouldSetResponderCapture={handleStartCapture}
          onMoveShouldSetResponder={handleMoveShouldSet}
          onResponderGrant={resetDrag}
          onResponderMove={handleDragMove}
          onResponderRelease={handleDragRelease}
          onResponderTerminate={handleDragRelease}>
          <View style={styles.handleWrap}>
            <View
              style={[
                styles.handle,
                { backgroundColor: handleColor ?? borderColor },
              ]}
            />
          </View>

          <View style={[styles.header, { borderBottomColor: borderColor }]}>
            <ThemedText type="titleLg" style={titleColor ? { color: titleColor } : undefined}>
              {title}
            </ThemedText>
            {doneLabel ? (
              <Button
                label={doneLabel}
                size="sm"
                variant={doneVariant}
                onPress={handleRequestClose}
              />
            ) : null}
          </View>
        </View>

        {children}
      </Animated.View>
    </View>
  );

  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={handleRequestClose}>
      {avoidKeyboard ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.root}>
          {sheetBody}
        </KeyboardAvoidingView>
      ) : (
        sheetBody
      )}
    </Modal>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(18, 16, 14, 0.52)',
  },
  sheet: {
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.gutterXs,
    paddingBottom: Spacing.gutterMd,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
