import { Image, type ImageProps } from 'expo-image';
import { memo } from 'react';

import { useTheme } from '@/hooks/use-theme';

export type MediaImageProps = Omit<ImageProps, 'contentFit'> & {
  contentFit?: ImageProps['contentFit'];
};

export const MediaImage = memo(function MediaImage({
  style,
  contentFit = 'cover',
  cachePolicy = 'memory-disk',
  transition = 0,
  ...rest
}: MediaImageProps) {
  const theme = useTheme();

  return (
    <Image
      contentFit={contentFit}
      cachePolicy={cachePolicy}
      transition={transition}
      style={[{ backgroundColor: theme.surfaceContainer }, style]}
      {...rest}
    />
  );
});
