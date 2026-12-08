import { StyleSheet, View, useWindowDimensions } from 'react-native';
import type { ViewProps } from 'react-native';
import { breakpoints, spacing } from '../theme/tokens';

export function useLayout() {
  const { width } = useWindowDimensions();
  const tablet = width >= breakpoints.tablet;
  return { tablet, desktop: width >= breakpoints.desktop };
}

export function ResponsiveContainer({ style, ...props }: ViewProps) {
  const { tablet } = useLayout();
  return (
    <View
      {...props}
      style={[styles.container, { paddingHorizontal: tablet ? spacing.lg : spacing.md }, style]}
    />
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', maxWidth: breakpoints.content, alignSelf: 'center' },
});
