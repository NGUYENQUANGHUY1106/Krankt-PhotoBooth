import { useEffect } from 'react';
import type { DragProps } from './drag';
import type { Desk } from './desk';
const mime = 'application/x-krankt-layer';
export function Drag({ children, value, drop, fill }: DragProps) {
  return (
    <div
      draggable={!!value}
      style={
        fill
          ? { display: 'flex', flex: 1, minHeight: 0, alignSelf: 'stretch', touchAction: 'none', userSelect: 'none' }
          : undefined
      }
      onDragStart={
        value
          ? (e) => {
              e.dataTransfer.setData(mime, value);
              e.dataTransfer.effectAllowed = 'copyMove';
            }
          : undefined
      }
      onDragOver={
        drop
          ? (e) => {
              if (e.dataTransfer.types.includes(mime)) e.preventDefault();
            }
          : undefined
      }
      onDrop={
        drop
          ? (e) => {
              const s = e.dataTransfer.getData(mime);
              if (!s) return;
              e.preventDefault();
              const r = e.currentTarget.getBoundingClientRect();
              drop(s, { x: e.clientX - r.left, y: e.clientY - r.top });
            }
          : undefined
      }
    >
      {children}
    </div>
  );
}
export function useShortcuts(a: Desk) {
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.isComposing ||
        e.defaultPrevented ||
        e.altKey ||
        a.framePicker ||
        a.screen !== 'edit' ||
        (e.target instanceof Element && e.target.closest('input,textarea,[contenteditable=true],[role=dialog]'))
      )
        return;
      const k = e.key.toLowerCase(),
        cmd = e.ctrlKey || e.metaKey;
      if (k === 'escape') {
        a.cancel();
        a.select([]);
      } else if (a.mode) return;
      else if (cmd && k === 'z') a.undo(e.shiftKey);
      else if (!a.selected.some((l) => !l.locked)) return;
      else if (cmd && k === 'd') a.clone();
      else if (!cmd && (k === 'delete' || k === 'backspace')) a.erase();
      else if (!cmd && k.startsWith('arrow')) {
        const step = e.shiftKey ? 10 : 1;
        a.shift(
          k === 'arrowright' ? step : k === 'arrowleft' ? -step : 0,
          k === 'arrowdown' ? step : k === 'arrowup' ? -step : 0,
        );
      } else return;
      e.preventDefault();
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [a]);
}
