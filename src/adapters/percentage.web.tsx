import { palette } from '../theme/tokens';
import type { PercentageProps } from './percentage';

export function Percentage({ label, value, change }: PercentageProps) {
  return <input type="range" aria-label={label} min={0} max={100} value={value}
    style={{ width: '100%', margin: 0, height: 32, cursor: 'pointer', accentColor: palette.primary }}
    onChange={(event) => change(Number(event.target.value))} />;
}
