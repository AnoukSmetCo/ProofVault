import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { timing } from '@/lib/motion';

type CountdownBarProps = {
  /** 0..1 of the window already used. */
  progress: number;
  color: string;
};

/** A thick bar that draws in once to show how much of the window is gone. */
export function CountdownBar({ progress, color }: CountdownBarProps) {
  const reduced = useReducedMotion();
  const width = useSharedValue(reduced ? progress : 0);

  useEffect(() => {
    width.set(reduced ? progress : withTiming(progress, timing.draw));
  }, [progress, reduced, width]);

  const style = useAnimatedStyle(() => ({ width: `${Math.max(0.03, width.get()) * 100}%` }));

  return (
    <View className="h-1.5 w-full overflow-hidden rounded-full bg-surface-secondary">
      <Animated.View style={[{ height: '100%', borderRadius: 999, backgroundColor: color }, style]} />
    </View>
  );
}
