import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import type { GestureResponderEvent } from 'react-native';
import { palette, type } from '../../theme/tokens';
import { neutral } from './desk';
import type { Desk } from './desk';
import { bounds, clamp, freshId, hit, inside, plane, rotate } from './document';
import type { Layer, Point, Sheet } from './document';
import { Drag } from './drag';
import { drawStroke, fitZoom, move, picked, snapAngle } from './operations';
const distance = (p: Point, q: Point) => Math.hypot(q.x - p.x, q.y - p.y);
const angle = (p: Point, q: Point) => (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
const diff = (p: Point, q: Point) => ({ x: p.x - q.x, y: p.y - q.y });
const plus = (p: Point, q: Point) => ({ x: p.x + q.x, y: p.y + q.y });
const edge = { borderColor: palette.primary, borderWidth: 1.5 } as const;
const guide = { borderColor: '#DD8056', borderWidth: 1, borderStyle: 'dashed' } as const;
type Gesture = { update: (p: Point, q?: Point) => void; finish: () => void; stop: () => void };
export function Stage({ a }: { a: Desk }) {
  const { size, d, slots, engine, studio, active, assets, compare, view, layer } = a;
  const [area, resize] = useState({ width: 1, height: 1 });
  const [uri, set] = useState(''),
    [error, fail] = useState('');
  const [lines, setLines] = useState<Point>();
  const origin = useRef({ x: 0, y: 0, k: 1 });
  const gesture = useRef<Gesture | null>(null);
  const tap = useRef({ id: '', time: 0 });
  const k = Math.max(0.01, Math.min((area.width - 40) / size.width, (area.height - 40) / size.height)) * view.z;
  const w = k * size.width,
    h = k * size.height,
    x = (area.width - w) / 2 - view.x * k,
    y = (area.height - h) / 2 - view.y * k;
  const local = (p: Point) => ({ x: (p.x - x) / k, y: (p.y - y) / k });
  const slotAt = (p: Point) => slots.findIndex((b) => inside(p, b));
  const scale = Math.min(1, Math.max(0.22, Math.round(k * 14) / 10));
  useEffect(() => {
    const abort = new AbortController();
    const frame = requestAnimationFrame(() => {
      const doc = compare
        ? { ...d, placements: d.placements.map((p) => (p === active ? { ...p, look: neutral } : p)) }
        : d;
      engine
        .render(doc, studio.captures, assets, { scale, signal: abort.signal })
        .then((result) => {
          if (!abort.signal.aborted && typeof result === 'string') {
            set(result);
            fail('');
          }
        })
        .catch(() => {
          if (!abort.signal.aborted) fail('Chưa thể dựng ảnh. Kiểm tra ký tự, ảnh nhập hoặc hoàn tác.');
        });
    });
    return () => {
      cancelAnimationFrame(frame);
      abort.abort();
    };
  }, [active, assets, compare, d, engine, scale, studio.captures]);
  function onDrop(v: string, q: Point) {
    if (a.mode) return;
    const p = local(q),
      slot = slotAt(p);
    if (v.startsWith('photo:') && slot >= 0) a.place(slot, v.slice(6));
    if (v.startsWith('art:') && inside(p, { x: 0, y: 0, w: size.width, h: size.height })) {
      a.open('Sticker');
      a.sticker(v.slice(4), p);
    }
  }
  function begin(first: Point): Gesture {
    const index = slotAt(first),
      id = freshId(),
      drawing = a.tool === 'Vẽ' && !a.sample;
    const position = (l: Layer) => {
      const t = a.space(l);
      return t && bounds(l, t);
    };
    const old = layer && !layer.locked && !layer.hidden && position(layer);
    const corner = old && distance(first, plus(old, rotate({ x: old.w / 2, y: old.h / 2 }, old.angle))) * k < 16;
    const knob = old && distance(first, plus(old, rotate({ x: 0, y: -old.h / 2 - 24 / k }, old.angle))) * k < 16;
    const target =
      a.mode || drawing || a.source
        ? undefined
        : corner || knob
          ? layer
          : d.layers
              .slice()
              .reverse()
              .sort((l, r) => Number(!!l.target) - Number(!!r.target))
              .find((l) => {
                const t = a.space(l);
                return t && (!l.target || l.target === d.order[index]) && hit(l, t, first);
              });
    const ids = target ? (a.selected.includes(target) ? a.selection : [target.id]) : [];
    const members = picked(d, ids);
    const b = target && position(target);
    let changed: Sheet | undefined,
      moved = false,
      multi = false;
    let pair: Point | undefined;
    const path = [first];
    const draw = () => drawStroke(d, a.brush, path, id, layer, layer ? a.space(layer) : undefined);
    function display(next: Sheet) {
      changed = next;
      a.preview(next);
    }
    function stop() {
      gesture.current = null;
      a.registerCancel();
      setLines(undefined);
      a.preview(a.mode ? d : undefined);
    }
    if (target && !a.sample) a.select(ids);
    return {
      stop,
      update(p, q) {
        if (a.sample || (a.mode && a.mode !== 'crop')) return;
        if (q && !pair) {
          pair = q;
          multi = true;
          changed = undefined;
          a.preview(a.mode ? d : undefined);
        }
        if (multi && !q) return;
        const delta = diff(p, first);
        if (q && pair) {
          delta.x = (delta.x + q.x - pair.x) / 2;
          delta.y = (delta.y + q.y - pair.y) / 2;
        }
        moved = moved || distance(first, p) * k > 2 || !!q;
        if (!moved) return;
        const stretch = q && pair ? distance(p, q) / Math.max(1, distance(first, pair)) : 1;
        const turn = q && pair ? angle(p, q) - angle(first, pair) : 0;
        if (a.mode === 'crop' && active) {
          const t = plane(d, active.id, slots, studio.captures)!;
          const offset = rotate(delta, -t.angle);
          const crop = {
            ...active.crop,
            focus: { x: t.fx - offset.x / t.sx, y: t.fy - offset.y / t.sy },
            zoom: clamp(active.crop.zoom * stretch, 1, 6),
            angle: active.crop.angle + turn,
          };
          display({ ...d, placements: d.placements.map((v) => (v === active ? { ...v, crop } : v)) });
        } else if (b && target) {
          const factor = clamp(
            corner ? distance(p, b) / Math.max(1, distance(first, b)) : stretch,
            0.01 / target.w,
            4 / target.w,
          );
          const rotation = knob ? angle(b, p) - angle(b, first) : turn;
          const by = corner || knob ? { x: 0, y: 0 } : delta;
          const lines = { x: -1, y: -1 };
          if (a.snap && !knob && !corner && !q) {
            for (const axis of ['x', 'y'] as const) {
              const full = axis === 'x' ? size.width : size.height,
                half = (axis === 'x' ? b.w : b.h) / 2;
              for (const point of [full / 2, half, full - half])
                if (Math.abs(b[axis] + by[axis] - point) * k < 5) {
                  by[axis] = point - b[axis];
                  lines[axis] = point;
                  break;
                }
            }
          }
          setLines(lines);
          display({
            ...d,
            layers: d.layers.map((l) => {
              const t = a.space(l);
              return members.includes(l) && !l.locked && t
                ? move(l, t, b, by, factor, a.snap && rotation ? snapAngle(b.angle + rotation) - b.angle : rotation)
                : l;
            }),
          });
        } else if (drawing && !multi) {
          if (path.length < 6000) path.push(p);
          display(draw());
        } else if (q || view.z > 1 || index < 0) {
          const z = fitZoom(view.z * stretch);
          const anchor = pair
            ? { x: (first.x + pair.x) / 2 - size.width / 2, y: (first.y + pair.y) / 2 - size.height / 2 }
            : view;
          a.pan({
            x: clamp(anchor.x + ((view.x - anchor.x - delta.x) * view.z) / z, -size.width / 2, size.width / 2),
            y: clamp(anchor.y + ((view.y - anchor.y - delta.y) * view.z) / z, -size.height / 2, size.height / 2),
            z,
          });
        }
      },
      finish() {
        stop();
        if (a.sample) {
          const change = a.sample.change;
          a.setSample(undefined);
          engine
            .render(d, studio.captures, assets, { sample: first, scale })
            .then((v) => {
              if (typeof v === 'string') change(v);
            })
            .catch(() => a.notify('Hãy chạm vào bên trong giấy.'));
        } else if (a.mode === 'crop') {
          if (changed) a.preview(changed);
        } else if (a.mode) return;
        else if (drawing && !multi) {
          const result = changed ?? draw();
          if (result === d) a.notify('Chọn một nét vẽ chưa khóa trong Lớp trước khi tẩy.');
          else {
            a.apply(result);
            if (a.brush.pen !== 'Tẩy') a.select([id]);
          }
        } else if (changed) a.apply(changed);
        else if (!moved) {
          const key = target?.id ?? String(index),
            double = tap.current.id === key && Date.now() - tap.current.time < 370;
          tap.current = { id: key, time: Date.now() };
          if (target) a.chooseLayer(target, double);
          else if (index >= 0) {
            a.place(index);
            if (double && !a.source) a.crop(index);
          } else a.select([]);
        }
      },
    };
  }
  function start(e: GestureResponderEvent) {
    const t = e.nativeEvent;
    origin.current = { x: t.pageX - t.locationX + x, y: t.pageY - t.locationY + y, k };
    const g = begin(local({ x: t.locationX, y: t.locationY }));
    gesture.current = g;
    a.registerCancel(g.stop);
  }
  function drag(e: GestureResponderEvent) {
    const t = e.nativeEvent;
    const pos = (v: typeof t) => ({
      x: (v.pageX - origin.current.x) / origin.current.k,
      y: (v.pageY - origin.current.y) / origin.current.k,
    });
    gesture.current?.update(pos(t.touches[0] ?? t), t.touches[1] ? pos(t.touches[1]) : undefined);
  }
  const clean = a.screen !== 'edit';
  return (
    <Drag fill drop={clean ? undefined : onDrop}>
      <View
        testID="paper-stage"
        style={{ flex: 1, overflow: 'hidden', backgroundColor: palette.linen }}
        onLayout={(e) => {
          gesture.current?.stop();
          resize(e.nativeEvent.layout);
        }}
        onStartShouldSetResponder={() => !clean}
        onResponderGrant={start}
        onResponderMove={drag}
        onResponderTerminationRequest={() => false}
        onResponderRelease={() => gesture.current?.finish()}
        onResponderTerminate={() => gesture.current?.stop()}
      >
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: x,
            top: y,
            width: w,
            height: h,
            backgroundColor: palette.paper,
            boxShadow: '0px 6px 22px #372C2526',
          }}
        >
          {uri ? (
            <Image testID="sheet-image" cachePolicy="none" source={{ uri }} contentFit="fill" style={{ flex: 1 }} />
          ) : (
            <ActivityIndicator style={{ flex: 1 }} />
          )}
          {!clean && (
            <>
              {slots.map(
                (b, i) =>
                  (a.guides || !d.order[i] || (i === a.slot && ['Ảnh', 'Filter', 'Hiệu ứng'].includes(a.tool))) && (
                    <View
                      key={i}
                      style={{
                        position: 'absolute',
                        left: b.x * k,
                        top: b.y * k,
                        width: b.w * k,
                        height: b.h * k,
                        alignItems: 'center',
                        justifyContent: 'center',
                        ...(i === a.slot ? edge : guide),
                      }}
                    >
                      {!d.order[i] && <Text style={type.labelSmall}>+ {i + 1}</Text>}
                    </View>
                  ),
              )}
              {a.guides && (
                <>
                  <View style={{ ...guide, position: 'absolute', inset: 0 }} />
                  <View
                    style={{
                      ...guide,
                      position: 'absolute',
                      inset: 32 * k,
                      bottom: Math.max(32 * k, (h * d.caption) / 100),
                    }}
                  />
                </>
              )}
              {lines && lines.x >= 0 && (
                <View
                  style={{
                    position: 'absolute',
                    left: lines.x * k,
                    height: h,
                    width: 1,
                    backgroundColor: palette.primary,
                  }}
                />
              )}
              {lines && lines.y >= 0 && (
                <View
                  style={{
                    position: 'absolute',
                    top: lines.y * k,
                    width: w,
                    height: 1,
                    backgroundColor: palette.primary,
                  }}
                />
              )}
              {a.tool !== 'Vẽ' &&
                a.selected.map((l) => {
                  const t = a.space(l);
                  if (!t || l.hidden || l.locked) return null;
                  const b = bounds(l, t);
                  return (
                    <View
                      key={l.id}
                      style={{
                        ...edge,
                        position: 'absolute',
                        left: (b.x - b.w / 2) * k,
                        top: (b.y - b.h / 2) * k,
                        width: b.w * k,
                        height: b.h * k,
                        transform: [{ rotate: b.angle + 'deg' }],
                      }}
                    >
                      {layer === l && (
                        <>
                          <View
                            style={{
                              ...edge,
                              position: 'absolute',
                              right: -8,
                              bottom: -8,
                              width: 16,
                              height: 16,
                              borderRadius: 8,
                              backgroundColor: '#fff',
                            }}
                          />
                          <Text
                            style={{
                              position: 'absolute',
                              top: -36,
                              left: '50%',
                              marginLeft: -12,
                              width: 24,
                              lineHeight: 24,
                              borderRadius: 12,
                              textAlign: 'center',
                              backgroundColor: palette.primary,
                              color: '#fff',
                            }}
                          >
                            ↻
                          </Text>
                        </>
                      )}
                    </View>
                  );
                })}
            </>
          )}
        </View>
        {(error || a.sample) && (
          <Text
            pointerEvents="none"
            style={{ ...type.label, backgroundColor: palette.paper, color: palette.primary, padding: 8 }}
          >
            {error || 'Chạm để lấy màu'}
          </Text>
        )}
      </View>
    </Drag>
  );
}
