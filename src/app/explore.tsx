import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Card, Collapsible, Toggle } from '@/components/ui';
import { WebBadge } from '@/components/web-badge';
import { BottomTabInset, MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { useIsDarkTheme, useTheme } from '@/hooks/use-theme';

export default function ExploreScreen() {
  const theme = useTheme();
  const isDark = useIsDarkTheme();

  const [resumeEnabled, setResumeEnabled] = useState(true);
  const [hwDecode, setHwDecode] = useState(true);
  const [showBitrate, setShowBitrate] = useState(false);

  const swatches = [
    { label: 'Primary', hex: theme.primary },
    { label: 'Mocha', hex: theme.mocha },
    { label: 'Sand', hex: theme.sand },
    { label: 'Surface', hex: theme.surface },
    { label: 'Card', hex: theme.surfaceContainerLow },
    { label: 'Container', hex: theme.surfaceContainer },
    { label: 'Success', hex: theme.success },
    { label: 'Warning', hex: theme.warning },
  ];

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safeArea, { backgroundColor: theme.surface }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          Platform.OS === 'web' && styles.webTopPadding,
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <View style={styles.header}>
            <ThemedText type="headlineLgMobile">Explore</ThemedText>
            <ThemedText type="bodyMd" themeColor="onSurfaceVariant">
              Mocha &amp; Sand design system preview — active mode:{' '}
              <ThemedText type="labelLg" themeColor="primary">
                {isDark ? 'Deep Espresso (dark)' : 'Warm Cream (light)'}
              </ThemedText>
            </ThemedText>
          </View>

          <View style={styles.section}>
            <ThemedText type="headlineSm">Playback preferences</ThemedText>
            <Card style={styles.toggleCard}>
              <Toggle
                label="Resume watching"
                description="Remember where you left off in videos and albums"
                value={resumeEnabled}
                onValueChange={setResumeEnabled}
              />
              <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />
              <Toggle
                label="Hardware decoding"
                description="Smoother playback with lower battery use"
                value={hwDecode}
                onValueChange={setHwDecode}
              />
              <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />
              <Toggle
                label="Show technical specs"
                description="Display codec, bitrate, and duration in tabular mono"
                value={showBitrate}
                onValueChange={setShowBitrate}
              />
            </Card>
          </View>

          <View style={styles.section}>
            <ThemedText type="headlineSm">Palette</ThemedText>
            <View style={styles.swatchGrid}>
              {swatches.map((swatch) => (
                <Card key={swatch.label} variant="outlined" padded={false} style={styles.swatchCard}>
                  <View
                    style={[
                      styles.swatchColor,
                      {
                        backgroundColor: swatch.hex,
                        borderBottomColor: theme.outlineVariant,
                      },
                    ]}
                  />
                  <View style={styles.swatchMeta}>
                    <ThemedText type="labelMd" numberOfLines={1}>
                      {swatch.label}
                    </ThemedText>
                    <ThemedText type="monoSm" themeColor="onSurfaceVariant">
                      {swatch.hex}
                    </ThemedText>
                  </View>
                </Card>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <ThemedText type="headlineSm">Typography</ThemedText>
            <Card style={styles.typeCard}>
              <ThemedText type="displayLgMobile">Nunito Sans Display</ThemedText>
              <ThemedText type="headlineMd">Section headline</ThemedText>
              <ThemedText type="titleLg">Card or album title</ThemedText>
              <ThemedText type="bodyMd" themeColor="onSurfaceVariant">
                Open Sans keeps folder labels, descriptions, and settings calm and legible on
                every screen size.
              </ThemedText>
              <ThemedText type="monoSm" themeColor="primary">
                1:42:18  ·  1.4 GB  ·  24 videos
              </ThemedText>
            </Card>
          </View>

          <View style={styles.section}>
            <ThemedText type="headlineSm">Notes</ThemedText>
            <View style={styles.collapsibleList}>
              <Collapsible title="Elevation & shapes">
                <ThemedText type="bodySm" themeColor="onSurfaceVariant">
                  Cards use a 14px radius with soft tonal layering over the cream or espresso
                  canvas, 10px thumbnails, 6px badges, and full-pill buttons, chips, and toggles.
                </ThemedText>
              </Collapsible>

              <Collapsible title="Motion & responsiveness">
                <ThemedText type="bodySm" themeColor="onSurfaceVariant">
                  Playback controls and toggles respond in 100ms, entering surfaces settle in 220ms,
                  and exiting surfaces finish in 150ms. Nothing loops decoratively when paused.
                </ThemedText>
              </Collapsible>

              <Collapsible title="Local-first philosophy">
                <ThemedText type="bodySm" themeColor="onSurfaceVariant">
                  Built for everyday viewing and listening from device storage — plain-spoken copy,
                  tabular durations, and zero clutter.
                </ThemedText>
              </Collapsible>
            </View>
          </View>

          {Platform.OS === 'web' && <WebBadge />}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.gutterLg,
    paddingBottom: BottomTabInset + Spacing.gutterXl,
  },
  webTopPadding: {
    paddingTop: 84,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.section,
  },
  header: {
    gap: Spacing.gutterSm,
  },
  section: {
    gap: Spacing.gutterMd,
  },
  toggleCard: {
    gap: Spacing.gutterLg,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  swatchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.gutterMd,
  },
  swatchCard: {
    width: '47%',
    flexGrow: 1,
    minWidth: 140,
    borderRadius: Radii.lg,
  },
  swatchColor: {
    height: 52,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  swatchMeta: {
    padding: Spacing.gutterMd,
    gap: 2,
  },
  typeCard: {
    gap: Spacing.gutterSm,
  },
  collapsibleList: {
    gap: Spacing.gutterSm,
  },
});
