import { Image, type ImageStyle } from 'expo-image';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View, type StyleProp } from 'react-native';
import { WatchDialPlaceholder } from './WatchCard';

const WIKIMEDIA_HEADERS = {
  'User-Agent': 'BilekApp/1.0 (https://bilek.app)',
};

export function getWatchImageSource(uri: string) {
  const isWikimedia = /wikimedia\.org|wikipedia\.org/i.test(uri);
  return isWikimedia ? { uri, headers: WIKIMEDIA_HEADERS } : { uri };
}

interface WatchImageProps {
  uri: string | null | undefined;
  dialColor: string | null;
  placeholderSize?: number;
  style?: StyleProp<ImageStyle>;
}

/**
 * Saat fotoğrafını gösterir; Wikimedia sunucularının Android OkHttp 403 engelini
 * aşmak için User-Agent başlığı ekler ve yükleme hatasında 10:10 kadran çizimine döner.
 */
export function WatchImage({
  uri,
  dialColor,
  placeholderSize = 64,
  style,
}: WatchImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  if (!uri || failed) {
    return (
      <View style={styles.fallback}>
        <WatchDialPlaceholder
          dialColor={dialColor ?? '#1C1C22'}
          size={placeholderSize}
        />
      </View>
    );
  }

  return (
    <Image
      source={getWatchImageSource(uri)}
      style={[styles.image, style]}
      contentFit="cover"
      transition={200}
      onError={() => setFailed(true)}
    />
  );
}

const styles = StyleSheet.create({
  image: {
    width: '100%',
    height: '100%',
  },
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
