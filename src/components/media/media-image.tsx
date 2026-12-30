import { Image, type ImageProps } from 'expo-image';
import { memo } from 'react';

import { useTheme } from '@/hooks/use-theme';

export type MediaImageProps = Omit<ImageProps, 'contentFit'> & {
  contentFit?: ImageProps['contentFit'];
};

export const MediaImage = memo(function MediaImage({
  style,
  contentFit = 'cover',
  ...rest
}: MediaImageProps) {
  const theme = useTheme();

  return (
    <Image
      contentFit={contentFit}
      style={[{ backgroundColor: theme.surfaceContainer }, style]}
      {...rest}
    />
  );
});
