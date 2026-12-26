import type { ReactNode } from 'react';
import type { Point } from './document';
import type { Desk } from './desk';
export type DragProps = {
  children: ReactNode;
  value?: string;
  drop?: (value: string, position: Point) => void;
  fill?: boolean;
};
export function Drag({ children }: DragProps) {
  return <>{children}</>;
}
export function useShortcuts(_desk: Desk) {}
