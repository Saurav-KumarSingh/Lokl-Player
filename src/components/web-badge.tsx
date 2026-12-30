import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from './themed-text';

import { Radii, Spacing } from '@/constants/theme';
import { version } from '../../package.json';

export function WebBadge() {
  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <Image source={require('@/assets/images/favicon.png')} style={styles.icon} />
        <ThemedText type="titleSm" themeColor="onSurfaceVariant">
          Lokl Player
        </ThemedText>
      </View>
      <ThemedText type="monoSm" themeColor="onSurfaceVariant" style={styles.versionText}>
        v{version}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: Spacing.gutterXl,
    alignItems: 'center',
    gap: Spacing.gutterXs,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.gutterSm,
  },
  icon: {
    width: 20,
    height: 20,
    borderRadius: Radii.sm,
  },
  versionText: {
    textAlign: 'center',
  },
});
