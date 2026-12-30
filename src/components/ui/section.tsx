import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import type { SymbolName } from '@/components/ui/types';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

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

export function EmptyState({
  icon,
  title,
  message,
  loading = false,
  centered = false,
  action,
}: {
  icon?: SymbolName;
  title?: string;
  message: string;
  loading?: boolean;
  centered?: boolean;
  action?: ReactNode;
}) {
  const theme = useTheme();

  const card = (
    <Card variant="tonal" style={styles.emptyCard}>
      {loading ? (
        <View style={[styles.iconCircle, { backgroundColor: theme.surfaceContainerLowest }]}>
          <ActivityIndicator size="small" color={theme.primary} />
        </View>
      ) : icon ? (
        <View style={[styles.iconCircle, { backgroundColor: theme.surfaceContainerLowest }]}>
          <SymbolView name={icon} size={24} tintColor={theme.primary} />
        </View>
      ) : null}

      {title ? (
        <ThemedText type="titleMd" style={styles.centeredText}>
          {title}
        </ThemedText>
      ) : null}

      <ThemedText type="bodySm" themeColor="onSurfaceVariant" style={styles.centeredText}>
        {message}
      </ThemedText>

      {action ? <View style={styles.emptyAction}>{action}</View> : null}
    </Card>
  );

  if (centered) {
    return <View style={styles.centeredWrap}>{card}</View>;
  }

  return card;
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
    justifyContent: 'center',
    paddingVertical: Spacing.gutterXl,
    paddingHorizontal: Spacing.gutterLg,
    gap: Spacing.gutterSm,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.gutterXs,
  },
  centeredText: {
    textAlign: 'center',
    maxWidth: 280,
  },
  emptyAction: {
    marginTop: Spacing.gutterSm,
  },
  centeredWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: Spacing.gutterXl,
  },
});
