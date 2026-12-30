import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Motion, Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ToggleProps = {
  value: boolean;
  onValueChange: (next: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
};

const TRACK_WIDTH = 46;
const TRACK_HEIGHT = 26;
const THUMB_SIZE = 20;
const THUMB_OFFSET = 3;
const THUMB_TRAVEL = TRACK_WIDTH - THUMB_SIZE - THUMB_OFFSET * 2;

export function Toggle({
  value,
  onValueChange,
  label,
  description,
  disabled = false,
}: ToggleProps) {
  const theme = useTheme();
  const [translateX] = useState(() => new Animated.Value(value ? THUMB_TRAVEL : 0));

  useEffect(() => {
    Animated.timing(translateX, {
      toValue: value ? THUMB_TRAVEL : 0,
      duration: Motion.stateChange.duration,
      useNativeDriver: true,
    }).start();
  }, [value, translateX]);

  const switchControl = (
    <View
      style={[
        styles.track,
        {
          backgroundColor: value ? theme.primary : theme.surfaceContainerHighest,
          borderColor: value ? theme.primary : theme.outlineVariant,
          opacity: disabled ? 0.5 : 1,
        },
      ]}>
      <Animated.View
        style={[
          styles.thumb,
          {
            backgroundColor: value ? theme.onPrimary : theme.surfaceBright,
            transform: [{ translateX }],
          },
        ]}
      />
    </View>
  );

  if (!label && !description) {
    return (
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: value, disabled }}
        disabled={disabled}
        onPress={() => onValueChange(!value)}>
        {switchControl}
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={({ pressed }) => [styles.row, pressed && !disabled && { opacity: 0.85 }]}>
      <View style={styles.textColumn}>
        {label && <ThemedText type="titleMd">{label}</ThemedText>}
        {description && (
          <ThemedText type="bodySm" themeColor="onSurfaceVariant">
            {description}
          </ThemedText>
        )}
      </View>
      {switchControl}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.gutterLg,
  },
  textColumn: {
    flex: 1,
    gap: 2,
  },
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: Radii.full,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    padding: THUMB_OFFSET,
    justifyContent: 'center',
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: Radii.full,
  },
});
