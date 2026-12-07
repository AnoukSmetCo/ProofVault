import Ionicons from '@expo/vector-icons/Ionicons';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { Platform } from 'react-native';

type IconProps = {
  sf: SFSymbol;
  ion: ComponentProps<typeof Ionicons>['name'];
  size?: number;
  color: string;
};

/** SF Symbol on iOS, Ionicons elsewhere. */
export function Icon({ sf, ion, size = 20, color }: IconProps) {
  if (Platform.OS === 'ios') {
    return <SymbolView name={sf} size={size} tintColor={color} resizeMode="scaleAspectFit" />;
  }
  return <Ionicons name={ion} size={size} color={color} />;
}
