import { Image as ExpoImage } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { faviconUrl, initials, monogramColors, resolveBrand } from '@/features/receipts/utils/brands';

type BrandLogoProps = {
  merchant: string;
  /** Side of the rounded square, in points. */
  size?: number;
};

/**
 * The store's logo on a white tile. The monogram is always drawn underneath, so while the
 * icon loads, offline, on an error or when Google returns its tiny default globe, the
 * initials show instead.
 */
export function BrandLogo({ merchant, size = 44 }: BrandLogoProps) {
  const brand = resolveBrand(merchant);
  // Remount per domain so a renamed merchant starts fresh.
  return <BrandLogoTile key={brand.domain ?? 'none'} merchant={merchant} size={size} brand={brand} />;
}

function BrandLogoTile({
  merchant,
  size,
  brand,
}: {
  merchant: string;
  size: number;
  brand: ReturnType<typeof resolveBrand>;
}) {
  const [state, setState] = useState<'loading' | 'ok' | 'failed'>(brand.domain ? 'loading' : 'failed');
  const radius = Math.round(size * 0.28);
  const pastel = monogramColors(merchant.trim().toLowerCase() || '?');
  const monoBg = brand.color ? `${brand.color}1A` : pastel.bg;
  const monoFg = brand.color ?? pastel.fg;
  const letters = initials(merchant || '?');
  const showLogo = state === 'ok';
  const pad = Math.round(size * 0.16);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: showLogo ? '#FFFFFF' : monoBg,
          borderColor: showLogo ? '#E2E5EA' : 'transparent',
        },
      ]}>
      {!showLogo ? (
        <Text
          style={{
            color: monoFg,
            fontSize: Math.round(size * (letters.length > 1 ? 0.36 : 0.42)),
            fontWeight: '800',
            letterSpacing: 0.3,
          }}>
          {letters}
        </Text>
      ) : null}
      {brand.domain && state !== 'failed' ? (
        <ExpoImage
          source={{ uri: faviconUrl(brand.domain) }}
          cachePolicy="disk"
          contentFit="contain"
          transition={180}
          recyclingKey={brand.domain}
          style={[
            StyleSheet.absoluteFill,
            { margin: pad, borderRadius: Math.max(4, radius - pad), opacity: showLogo ? 1 : 0 },
          ]}
          onLoad={(e) => {
            // Google answers an unknown domain with a 16px globe; treat that as no logo.
            const w = e.source?.width ?? 0;
            setState(w > 0 && w < 32 ? 'failed' : 'ok');
          }}
          onError={() => setState('failed')}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
});
