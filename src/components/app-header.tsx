import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { memo, useCallback, useRef } from 'react';
import { Pressable, StyleSheet, TextInput, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing, Typography } from '@/constants/theme';
import { useSearch, useStrings } from '@/context/app-context';
import { useTheme } from '@/hooks/use-theme';

type AppHeaderProps = {
  onHeightChange?: (height: number) => void;
};

export const AppHeader = memo(function AppHeader({ onHeightChange }: AppHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const strings = useStrings();
  const { searchOpen, setSearchOpen, searchQuery, setSearchQuery } = useSearch();

  const handleToggleSearch = useCallback(() => {
    if (searchOpen) setSearchQuery('');
    setSearchOpen(!searchOpen);
  }, [searchOpen, setSearchOpen, setSearchQuery]);

  const lastHeightRef = useRef(0);
  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const next = Math.round(e.nativeEvent.layout.height);
      if (next !== lastHeightRef.current) {
        lastHeightRef.current = next;
        onHeightChange?.(next);
      }
    },
    [onHeightChange]
  );

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.wrapper,
        {
          paddingTop: insets.top,
          backgroundColor: theme.surface,
          borderBottomColor: theme.outlineVariant,
        },
      ]}>
      <View style={styles.bar}>
        <View style={styles.brandRow}>
          <Image source={require('@/assets/images/icon.png')} style={styles.logo} />
          <ThemedText type="headlineSm">{strings.app.name}</ThemedText>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            searchOpen ? strings.app.searchCloseLabel : strings.app.searchOpenLabel
          }
          onPress={handleToggleSearch}
          style={({ pressed }) => [
            styles.searchButton,
            {
              backgroundColor: theme.surfaceContainerLow,
              borderColor: theme.outlineVariant,
              opacity: pressed ? 0.8 : 1,
            },
          ]}>
          <SymbolView
            name={
              searchOpen
                ? { ios: 'xmark', android: 'close', web: 'close' }
                : { ios: 'magnifyingglass', android: 'search', web: 'search' }
            }
            size={17}
            tintColor={theme.onSurface}
          />
        </Pressable>
      </View>

      {searchOpen && (
        <View style={styles.searchRow}>
          <View
            style={[
              styles.searchInputWrap,
              {
                backgroundColor: theme.surfaceContainerLow,
                borderColor: theme.outlineVariant,
              },
            ]}>
            <SymbolView
              name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
              size={15}
              tintColor={theme.onSurfaceVariant}
            />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={strings.app.searchPlaceholder}
              placeholderTextColor={theme.onSurfaceVariant}
              style={[styles.searchInput, Typography.bodyMd, { color: theme.onSurface }]}
              returnKeyType="search"
              clearButtonMode="while-editing"
              autoFocus
            />
          </View>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  bar: {
    height: 62,
    paddingHorizontal: Spacing.pageMargin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logo: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
  },
  searchButton: {
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchRow: {
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: Spacing.gutterMd,
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radii.full,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.gutterMd,
    height: 40,
    gap: Spacing.gutterSm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
  },
});
