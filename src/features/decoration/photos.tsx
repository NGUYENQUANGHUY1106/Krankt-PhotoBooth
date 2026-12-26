import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { palette, type } from '../../theme/tokens';
import { FilterPanel } from '../filters/filter-panel';
import { Choices, Note, Paint, Row, Slider, Tag, Tile, ui } from './controls';
import { adjustments, assign, boxes, designs, effects, reflow } from './document';
import type { Crop, Sheet } from './document';
import { neutral } from './desk';
import type { Desk } from './desk';
import { Drag } from './drag';

export function Tray({ a }: { a: Desk }) {
  return (
    <View style={{ height: 68, alignItems: 'center', padding: 4, backgroundColor: palette.paper }}>
      <ScrollView
        horizontal
        style={{ maxWidth: '100%' }}
        contentContainerStyle={ui.line}
        showsHorizontalScrollIndicator={false}
      >
        {a.d.placements.map((p, i) => {
          const used = a.d.order.indexOf(p.id);
          const active = a.source === p.id || (!a.source && used === a.slot);
          return (
            <Drag key={p.id} value={'photo:' + p.id}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={'Nguồn ' + (i + 1)}
                accessibilityState={{ selected: active }}
                disabled={!!a.mode}
                onPress={() => {
                  a.select([]);
                  if (used >= 0) a.setSlot(used);
                  a.choose(a.source === p.id ? undefined : p.id);
                }}
                style={[ui.card, { width: 62, height: 56, padding: 2 }, active && ui.active]}
              >
                <Image
                  source={{ uri: a.studio.captures[p.source].uri }}
                  cachePolicy="none"
                  style={{ width: 54, height: 48, borderRadius: 10 }}
                />
                <Text
                  style={[
                    type.labelSmall,
                    {
                      position: 'absolute',
                      bottom: 1,
                      right: 1,
                      backgroundColor: used < 0 ? palette.muted : palette.forest,
                      color: '#fff',
                      paddingHorizontal: 5,
                      borderRadius: 6,
                    },
                  ]}
                >
                  {used < 0 ? '+' : 'Ô ' + (used + 1)}
                </Text>
              </Pressable>
            </Drag>
          );
        })}
      </ScrollView>
    </View>
  );
}
export function Layouts({ a }: { a: Desk }) {
  const [count, filter] = useState('Mọi ô'),
    [ratio, aspect] = useState('Mọi khổ');
  const { d } = a;
  function update(k: keyof Sheet, n: number) {
    a.patch({ [k]: n }, k);
  }
  return (
    <>
      <Choices items={['Mọi ô', '1', '2', '3', '4', '6']} value={count} choose={filter} />
      <Choices items={['Mọi khổ', 'Dọc', 'Vuông', 'Ngang']} value={ratio} choose={aspect} />
      <Row>
        {Object.entries(designs).map(([key, s]) => {
          const sheet = reflow(a.base, key),
            slots = boxes(sheet);
          if (
            (count !== 'Mọi ô' && +count !== slots.length) ||
            (ratio !== 'Mọi khổ' && ratio !== (s.width === s.height ? 'Vuông' : s.width < s.height ? 'Dọc' : 'Ngang'))
          )
            return null;
          const k = 66 / Math.max(s.width, s.height);
          return (
            <Tile
              key={key}
              name={s.name}
              on={d.layout === key}
              run={() => {
                a.setMode('layout');
                a.preview(sheet);
              }}
            >
              <View style={{ height: 70, justifyContent: 'center' }}>
                <View style={{ width: s.width * k, height: s.height * k, backgroundColor: palette.linen }}>
                  {slots.map((b, i) => (
                    <View
                      key={i}
                      style={{
                        position: 'absolute',
                        left: b.x * k,
                        top: b.y * k,
                        width: b.w * k,
                        height: b.h * k,
                        backgroundColor: i % 2 ? palette.primary : palette.forest,
                        borderWidth: 0.6,
                        borderColor: palette.paper,
                      }}
                    />
                  ))}
                </View>
              </View>
            </Tile>
          );
        })}
      </Row>
      {d.frame ? (
        <Note>Khung thư viện có ô cố định. Gỡ khung để chỉnh các khoảng cách.</Note>
      ) : (
        <>
          <Slider name="Lề ngoài" value={d.margin} max={150} change={(n) => update('margin', n)} />
          <Slider name="Khoảng cách" value={d.gap} change={(n) => update('gap', n)} />
          <Slider name="Bo góc" value={d.round} max={160} change={(n) => update('round', n)} />
          <Slider name="Độ dày viền" value={d.border} max={50} change={(n) => update('border', n)} />
          <Paint a={a} name="Màu viền" value={d.edge} change={(edge) => a.patch({ edge })} />
          <Slider name="Chú thích (%)" value={d.caption} max={25} change={(n) => update('caption', n)} />
        </>
      )}
      <Tag
        name="Khôi phục bố cục ban đầu"
        run={() => {
          const sheet = reflow(a.base, a.studio.layout!, a.studio.frame);
          a.setMode('layout');
          a.preview({ ...sheet, margin: 50, gap: 26, border: 0, round: 0 });
        }}
      />
    </>
  );
}
export function Photos({ a }: { a: Desk }) {
  const { active: p, slot, d, tool } = a;
  const [target, set] = useState<number>();
  function swap(i: number) {
    if (target !== undefined) {
      const order = d.order.slice();
      [order[target], order[i]] = [order[i], order[target]];
      a.patch({ order });
      set(undefined);
      a.setSlot(i);
    } else a.place(i);
  }
  const c = p?.crop;
  function adjust(v: Partial<Crop>, k?: string) {
    if (c) a.editPhoto({ crop: { ...c, ...v } }, k);
  }
  if (a.mode === 'crop' && c)
    return (
      <>
        <Note>Kéo ảnh trong ô {slot + 1} để căn mặt. Chụm hai ngón để xoay và thu phóng.</Note>
        <Slider
          name="Thu phóng"
          value={c.zoom}
          min={1}
          max={6}
          step={0.01}
          change={(zoom) => adjust({ zoom }, 'zoom')}
        />
        <Slider name="Xoay ảnh" value={c.angle} min={-180} max={180} change={(angle) => adjust({ angle }, 'angle')} />
        <Row>
          <Tag name="Lật ngang" on={c.mirrorX} run={() => adjust({ mirrorX: !c.mirrorX })} />
          <Tag name="Lật dọc" on={c.mirrorY} run={() => adjust({ mirrorY: !c.mirrorY })} />
          <Tag name="Căn giữa" run={() => adjust({ focus: { x: 0.5, y: 0.5 } })} />
          <Tag name="Vừa khung" on={c.fit} run={() => adjust({ fit: true, zoom: 1 })} />
          <Tag name="Phủ kín" on={!c.fit} run={() => adjust({ fit: false, zoom: 1 })} />
          <Tag name="Đặt lại" run={a.resetCrop} />
        </Row>
      </>
    );
  return (
    <>
      <Row>
        {d.order.map((id, i) => (
          <Tag key={i} name={'Ô ' + (i + 1)} on={slot === i} run={() => swap(i)} />
        ))}
      </Row>
      {tool === 'Ảnh' ? (
        <>
          <Note>
            {target !== undefined
              ? 'Chọn ô thứ hai phía trên để đổi chỗ.'
              : 'Kéo ảnh từ khay hoặc chạm vào ảnh rồi chọn ô. Chạm đúp vào ô để cắt.'}
          </Note>
          <Row>
            {p && (
              <>
                <Tag name="Chỉnh khung cắt" icon="crop" main run={() => a.crop()} />
                <Tag
                  name="Đổi hai ô"
                  on={target !== undefined}
                  run={() => set(target === undefined ? slot : undefined)}
                />
                <Tag
                  name="Gỡ khỏi ô"
                  run={() => {
                    a.apply(assign(d, slot, null));
                    a.choose(undefined);
                  }}
                />
              </>
            )}
            {p && d.order.length > 1 && (
              <Tag
                name="Dùng lại ảnh này"
                run={() => {
                  const next = d.order.findIndex((id) => !id);
                  a.place(next < 0 ? (slot + 1) % d.order.length : next, p.id, true);
                }}
              />
            )}
          </Row>
          <Note>Khi dùng lại, bản sao sẽ vào ô trống hoặc thay ô kế tiếp. Ảnh cũ vẫn nằm trong khay.</Note>
        </>
      ) : !p ? (
        <Note>Chọn một ô có ảnh để chỉnh màu.</Note>
      ) : (
        <ColorTools a={a} />
      )}
    </>
  );
}
function ColorTools({ a }: { a: Desk }) {
  const p = a.active!,
    look = p.look;
  const tune = look.tune;
  const effect = a.tool === 'Hiệu ứng';
  const keys = effect ? effects : adjustments;
  const all = (keys: string[]) =>
    a.patch({
      placements: a.d.placements.map((q) => ({
        ...q,
        look: { ...q.look, tune: { ...q.look.tune, ...Object.fromEntries(keys.map((k) => [k, tune[k] ?? 0])) } },
      })),
    });
  return (
    <>
      <Row>
        <Tag
          name="Sao chép màu"
          run={() => {
            a.copy(look);
            a.notify('Đã sao chép màu và hiệu ứng.');
          }}
        />
        <Tag name="Dán màu" disabled={!a.clipboard} run={() => a.color(a.clipboard!)} />
        <Tag name="Đặt lại màu" run={() => a.color(neutral)} />
      </Row>
      {!effect ? (
        <FilterPanel
          source={a.studio.captures[p.source].uri}
          value={look}
          comparing={a.compare}
          compare={a.setCompare}
          change={(edit) => a.color({ ...edit, tune }, 'filter' + p.id + edit.filter)}
          applyAll={({ filter, amount }) =>
            a.patch({ placements: a.d.placements.map((q) => ({ ...q, look: { ...q.look, filter, amount } })) })
          }
        />
      ) : (
        <Pressable
          accessibilityRole="button"
          onPressIn={() => a.setCompare(true)}
          onPressOut={() => a.setCompare(false)}
          style={ui.card}
        >
          <Text style={ui.label}>Giữ để xem ảnh gốc</Text>
        </Pressable>
      )}
      <Tag name={effect ? 'Áp hiệu ứng cho tất cả' : 'Áp điều chỉnh cho tất cả'} run={() => all(keys)} />
      {keys.map((k, i) => (
        <Slider
          name={k}
          key={k}
          value={tune[k] ?? 0}
          min={effect || i === 7 ? 0 : -100}
          reset={0}
          change={(v) => a.color({ ...look, tune: { ...tune, [k]: v } }, p.id + k)}
        />
      ))}
    </>
  );
}
