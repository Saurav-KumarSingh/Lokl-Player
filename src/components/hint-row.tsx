import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from './themed-text';

import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type HintRowProps = {
  title?: string;
  hint?: ReactNode;
};

export function HintRow({ title = 'Try editing', hint = 'src/app/index.tsx' }: HintRowProps) {
  const theme = useTheme();

  return (
    <View style={styles.stepRow}>
      <ThemedText type="bodyMd" themeColor="onSurface">
        {title}
      </ThemedText>
      <View
        style={[
          styles.badge,
          {
            backgroundColor: theme.secondaryContainer,
          },
        ]}>
        <ThemedText type="monoSm" themeColor="onSecondaryContainer">
          {hint}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stepRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.gutterMd,
  },
  badge: {
    borderRadius: Radii.sm,
    paddingVertical: Spacing.gutterXs,
    paddingHorizontal: Spacing.gutterSm,
  },
});
