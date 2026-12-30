import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, type ViewStyle } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ScreenProps = {
  children: ReactNode;
  searchable?: boolean;
  contentStyle?: ViewStyle;
};

export function Screen({ children, searchable = false, contentStyle }: ScreenProps) {
  const theme = useTheme();

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.surface }]}
      contentContainerStyle={[styles.content, contentStyle]}
      keyboardShouldPersistTaps={searchable ? 'handled' : undefined}
      keyboardDismissMode={searchable ? 'on-drag' : 'none'}
      showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.gutterLg,
    paddingBottom: Spacing.gutterXl,
    gap: Spacing.gutterXl,
  },
});
