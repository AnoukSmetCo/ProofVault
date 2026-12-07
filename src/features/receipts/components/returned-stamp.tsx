import { useEffect } from 'react';
import { Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { durations, easings } from '@/lib/motion';

type ReturnedStampProps = {
  label: string;
  color: string;
  /** True when the stamp should slam in now (rather than already being there). */
  animate: boolean;
};

/** The rubber stamp that lands on the receipt when it is marked returned. */
export function ReturnedStamp({ label, color, animate }: ReturnedStampProps) {
  const reduced = useReducedMotion();
  const play = animate && !reduced;
  const scale = useSharedValue(play ? 1.8 : 1);
  const opacity = useSharedValue(play ? 0 : 1);

  useEffect(() => {
    if (!play) return;
    opacity.set(withTiming(1, { duration: durations.fast, easing: easings.enter }));
    scale.set(
      withSequence(
        withTiming(0.92, { duration: durations.base, easing: easings.exit }),
        withTiming(1, { duration: durations.fast, easing: easings.enter }),
      ),
    );
  }, [play, opacity, scale]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ rotate: '-12deg' }, { scale: scale.get() }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          alignSelf: 'center',
          top: '38%',
          borderWidth: 3,
          borderColor: color,
          borderRadius: 10,
          paddingHorizontal: 16,
          paddingVertical: 6,
          backgroundColor: 'rgba(255,255,255,0.75)',
        },
        style,
      ]}>
      <Text style={{ color, fontSize: 26, fontWeight: '900', letterSpacing: 4 }} className="font-mono">
        {label}
      </Text>
    </Animated.View>
  );
}
