import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Radii, Spacing } from '@/constants/theme';

export type BottomSheetProps = {
  visible: boolean;
  title: string;
  doneLabel: string;
  backgroundColor: string;
  borderColor: string;
  titleColor?: string;
  doneVariant?: 'primary' | 'tonal';
  maxHeight?: `${number}%`;
  onClose: () => void;
  children: ReactNode;
};

/**
 * Reusable slide-up bottom sheet modal shared by player options, audio queue,
 * and playlist track picker. Mounts only when `visible` is true.
 */
export function BottomSheet({
  visible,
  title,
  doneLabel,
  backgroundColor,
  borderColor,
  titleColor,
  doneVariant = 'tonal',
  maxHeight = '72%',
  onClose,
  children,
}: BottomSheetProps) {
  const insets = useSafeAreaInsets();

  if (!visible) {
    return null;
  }

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor,
              borderTopColor: borderColor,
              maxHeight,
              paddingBottom: Math.max(insets.bottom, Spacing.gutterLg),
            },
          ]}>
          <View style={[styles.header, { borderBottomColor: borderColor }]}>
            <ThemedText type="titleLg" style={titleColor ? { color: titleColor } : undefined}>
              {title}
            </ThemedText>
            <Button label={doneLabel} size="sm" variant={doneVariant} onPress={onClose} />
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 16, 14, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: Spacing.gutterMd,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
