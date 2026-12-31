import { memo, useCallback, useRef } from 'react';
import {
  StyleSheet,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';

export type ScrubberBarProps = {
  /** Normalized progress in [0, 1]. */
  progress: number;
  currentLabel: string;
  durationLabel: string;
  trackColor: string;
  fillColor: string;
  thumbColor: string;
  labelColor: string;
  thumbSize?: number;
  onScrubStart?: (ratio: number) => void;
  onScrubMove?: (ratio: number) => void;
  onScrubEnd: (ratio: number) => void;
  onScrubCancel?: () => void;
};

/**
 * Reusable interactive progress scrubber with Android-safe touch math:
 * `pointerEvents="none"` on the inner track ensures `locationX` is always
 * measured relative to the outer touch container.
 */
export const ScrubberBar = memo(function ScrubberBar({
  progress,
  currentLabel,
  durationLabel,
  trackColor,
  fillColor,
  thumbColor,
  labelColor,
  thumbSize = 12,
  onScrubStart,
  onScrubMove,
  onScrubEnd,
  onScrubCancel,
}: ScrubberBarProps) {
  const trackWidthRef = useRef(0);
  const halfThumb = thumbSize / 2;

  const computeRatio = useCallback(
    (evt: GestureResponderEvent) => {
      const innerWidth = trackWidthRef.current - thumbSize;
      if (innerWidth <= 0) return 0;
      return Math.min(1, Math.max(0, (evt.nativeEvent.locationX - halfThumb) / innerWidth));
    },
    [thumbSize, halfThumb]
  );

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    trackWidthRef.current = e.nativeEvent.layout.width;
  }, []);

  const handleGrant = useCallback(
    (evt: GestureResponderEvent) => {
      onScrubStart?.(computeRatio(evt));
    },
    [computeRatio, onScrubStart]
  );

  const handleMove = useCallback(
    (evt: GestureResponderEvent) => {
      onScrubMove?.(computeRatio(evt));
    },
    [computeRatio, onScrubMove]
  );

  const handleRelease = useCallback(
    (evt: GestureResponderEvent) => {
      onScrubEnd(computeRatio(evt));
    },
    [computeRatio, onScrubEnd]
  );

  const handleTerminate = useCallback(() => {
    onScrubCancel?.();
  }, [onScrubCancel]);

  const pct = Math.round(Math.min(100, Math.max(0, progress * 100)) * 10) / 10;

  return (
    <View style={styles.section}>
      <View
        onLayout={handleLayout}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={handleGrant}
        onResponderMove={handleMove}
        onResponderRelease={handleRelease}
        onResponderTerminate={handleTerminate}
        style={[styles.touch, { paddingHorizontal: halfThumb }]}>
        <View style={[styles.track, { backgroundColor: trackColor }]} pointerEvents="none">
          <View style={[styles.fill, { width: `${pct}%`, backgroundColor: fillColor }]} />
          <View
            style={[
              styles.thumb,
              {
                left: `${pct}%`,
                width: thumbSize,
                height: thumbSize,
                borderRadius: halfThumb,
                marginLeft: -halfThumb,
                backgroundColor: thumbColor,
              },
            ]}
          />
        </View>
      </View>

      <View style={styles.timeRow}>
        <ThemedText type="monoSm" style={{ color: labelColor }}>
          {currentLabel}
        </ThemedText>
        <ThemedText type="monoSm" style={{ color: labelColor }}>
          {durationLabel}
        </ThemedText>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  section: {
    gap: 4,
  },
  touch: {
    height: 30,
    justifyContent: 'center',
  },
  track: {
    height: 6,
    borderRadius: 3,
    position: 'relative',
    justifyContent: 'center',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  thumb: {
    position: 'absolute',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
