import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Spacing } from '@/constants/theme';

export function ScreenHeader({ title, action }: { title: string; action?: ReactNode }) {
  if (!action) {
    return <ThemedText type="headlineLgMobile">{title}</ThemedText>;
  }

  return (
    <View style={styles.titleRow}>
      <ThemedText type="headlineLgMobile">{title}</ThemedText>
      {action}
    </View>
  );
}

export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      {action ? (
        <View style={styles.sectionHeader}>
          <ThemedText type="titleMd">{title}</ThemedText>
          {action}
        </View>
      ) : (
        <ThemedText type="titleMd">{title}</ThemedText>
      )}
      {children}
    </View>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <Card variant="tonal" style={styles.emptyCard}>
      <ThemedText type="bodyMd" themeColor="onSurfaceVariant">
        {message}
      </ThemedText>
    </Card>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.gutterMd,
  },
  section: {
    gap: Spacing.gutterSm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.gutterMd,
  },
  emptyCard: {
    alignItems: 'center',
  },
});
