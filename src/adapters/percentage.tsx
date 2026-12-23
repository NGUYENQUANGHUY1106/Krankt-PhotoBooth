import { useRef } from 'react';
import { View } from 'react-native';
import { palette } from '../theme/tokens';

export type PercentageProps = { label: string; value: number; change: (value: number) => void };
export function Percentage({ label, value, change }: PercentageProps) {
  const width = useRef(1);
  const update = (n: number) => change(Math.max(0, Math.min(100, Math.round(n))));
  return <View accessible accessibilityRole="adjustable" accessibilityLabel={label}
    accessibilityValue={{ min: 0, max: 100, now: value }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
    onAccessibilityAction={(event) => update(value + (event.nativeEvent.actionName === 'increment' ? 5 : -5))}
    onLayout={(event) => { width.current = Math.max(1, event.nativeEvent.layout.width); }}
    onStartShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
    onResponderGrant={(event) => update(event.nativeEvent.locationX * 100 / width.current)}
    onResponderMove={(event) => update(event.nativeEvent.locationX * 100 / width.current)}
    style={{ height: 44, justifyContent: 'center', marginHorizontal: 10 }}>
    <View pointerEvents="none" style={{ height: 6, backgroundColor: palette.linen, borderRadius: 3 }}>
      <View style={{ width: `${value}%`, height: 6, backgroundColor: palette.primary, borderRadius: 3 }} />
      <View style={{ position: 'absolute', left: `${value}%`, marginLeft: -10, top: -7,
        height: 20, width: 20, backgroundColor: palette.primary, borderRadius: 10 }} />
    </View>
  </View>;
}
