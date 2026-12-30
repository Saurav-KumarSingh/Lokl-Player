import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from './themed-text';

import { Spacing } from '@/constants/theme';
import { version } from '../../package.json';

export function WebBadge() {
  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <Image source={require('@/assets/images/favicon.png')} style={styles.icon} />
        <ThemedText type="smallBold" themeColor="textSecondary">
          Lokl Player
        </ThemedText>
      </View>
      <ThemedText type="code" themeColor="textSecondary" style={styles.versionText}>
        v{version}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.five,
    alignItems: 'center',
    gap: Spacing.one,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  icon: {
    width: 20,
    height: 20,
    borderRadius: 5,
  },
  versionText: {
    textAlign: 'center',
  },
});
