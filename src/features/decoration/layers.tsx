import { useMemo } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { palette } from '../../theme/tokens';
import { Stamp } from './art-panel';
import { Art, Choices, Note, Paint, Row, Slider, Tag, ui } from './controls';
import type { Layer } from './document';
import type { Desk } from './desk';
import { freshId } from './document';
import { Drag } from './drag';
import { align } from './operations';
import { library } from './stickers';
function LayerIcon({ a: { engine, assets }, layer }: { a: Desk; layer: Layer }) {
  const uri = useMemo(() => {
    try {
      return engine.layerIcon(layer, assets);
    } catch {
      return undefined;
    }
  }, [engine, assets, layer]);
  return uri ? <Art uri={uri} width={40} /> : <Note>Lỗi</Note>;
}
export function Properties({ a }: { a: Desk }) {
  const l = a.layer;
  if (!l) return null;
  const idx = a.d.layers.indexOf(l);
  const tag = a.d.order.indexOf(l.target ?? null);
  const peers = a.d.layers.filter((p) => p.target === l.target);
  const position = peers.indexOf(l);
  const move = (to: number) => a.sort(l.id, a.d.layers.indexOf(peers[to]));
  const inTray = !!l.target && tag < 0;
  return (
    <View style={ui.group}>
      <Text style={ui.label}>
        {l.name} · {l.target ? (inTray ? 'Trong khay' : 'Ô ' + (tag + 1)) : 'Trên toàn tờ'}
      </Text>
      <Row>
        <Tag icon="lock" name={l.locked ? 'Mở khóa' : 'Khóa'} run={() => a.edit({ locked: !l.locked })} />
        {!l.locked && (
          <>
            <Tag
              icon={l.hidden ? 'visibility' : 'visibility_off'}
              name={l.hidden ? 'Hiện' : 'Ẩn'}
              run={() => a.edit({ hidden: !l.hidden })}
            />
            <Tag name="Nhân đôi" run={a.clone} />
            <Tag icon="delete" name="Xóa" run={a.erase} />
          </>
        )}
      </Row>
      {!l.locked && (
        <>
          <Row>
            <Tag name="Trên toàn tờ" on={!l.target} run={() => a.attach(l)} />
            <Tag
              name={'Gắn vào ảnh ' + (a.slot + 1)}
              disabled={!a.active}
              on={!!l.target && a.active?.id === l.target}
              run={() => a.attach(l, a.active?.id)}
            />
          </Row>
          <Row>
            <Tag name="Lật ngang" on={l.flipX} run={() => a.edit({ flipX: !l.flipX })} />
            <Tag name="Lật dọc" on={l.flipY} run={() => a.edit({ flipY: !l.flipY })} />
            <Tag name="Bóng đổ" on={l.shadow} run={() => a.edit({ shadow: !l.shadow })} />
          </Row>
          <Slider
            name="Xoay (°)"
            value={l.angle}
            min={-360}
            max={360}
            change={(angle) => a.edit({ angle }, 'rotate')}
          />
          <Slider
            name="Kích thước"
            value={l.w}
            min={0.02}
            max={2}
            step={0.01}
            change={(w) => a.edit({ w, h: (l.h * w) / l.w }, 'scale')}
          />
          <Slider name="Độ hiện (%)" value={l.opacity} change={(opacity) => a.edit({ opacity }, 'alpha')} />
          {!l.ink && (
            <Slider name="Viền trắng" max={12} value={l.outline} change={(outline) => a.edit({ outline }, 'outline')} />
          )}
          {(l.ink || (l.sticker && library.get(l.sticker)?.recolor)) && (
            <Paint a={a} value={l.color} change={(color) => a.edit({ color })} />
          )}
          <Row>
            <Tag name="Lên đầu" disabled={position === peers.length - 1} run={() => move(peers.length - 1)} />
            <Tag name="Lên" disabled={position === peers.length - 1} run={() => move(position + 1)} />
            <Tag name="Xuống" disabled={!position} run={() => move(position - 1)} />
            <Tag name="Xuống cuối" disabled={!position} run={() => move(0)} />
          </Row>
          <Tag
            name="Đưa về vùng nhìn thấy"
            disabled={idx < 0}
            run={() => {
              const t = a.space(l);
              if (t) {
                a.edit(t.inverse({ x: t.cx, y: t.cy }));
                a.pan({ x: 0, y: 0, z: 1 });
              } else a.attach(l);
            }}
          />
        </>
      )}
    </View>
  );
}
export function Layers({ a }: { a: Desk }) {
  const { layer, selected, d } = a;
  const mixed = selected.some((l) => l.target !== layer?.target || l.locked);
  function group(group?: string) {
    a.patch({ layers: d.layers.map((l) => (selected.includes(l) && !l.locked ? { ...l, group } : l)) });
  }
  return (
    <>
      <Note>Chọn dấu cộng để chọn nhiều lớp cùng phạm vi. Kéo để sắp xếp hoặc dùng các nút lên xuống.</Note>
      {layer && (
        <TextInput
          style={ui.field}
          editable={!layer.locked}
          accessibilityLabel="Tên lớp"
          value={layer.name}
          onChangeText={(name) => a.edit({ name }, 'rename')}
          maxLength={60}
        />
      )}
      <Row>
        {layer && (layer.sticker || layer.label) && <Tag name="Sửa nội dung" run={() => a.chooseLayer(layer, true)} />}
        <Tag name="Gom nhóm" disabled={mixed || selected.length < 2} run={() => group(freshId())} />
        <Tag name="Tách nhóm" disabled={!layer?.group || mixed} run={() => group()} />
      </Row>
      {!mixed && selected.length > 1 && (
        <Choices
          items={['Trái', 'Phải', 'Trên', 'Dưới', 'Giữa ngang', 'Giữa dọc', 'Đều ngang', 'Đều dọc']}
          choose={(key) => a.apply(align(d, a.selection, key, layer && a.space(layer)))}
        />
      )}
      {!d.layers.length && <Note>Thêm chữ, sticker hoặc vẽ lên giấy để tạo lớp.</Note>}
      {d.layers
        .slice()
        .reverse()
        .map((l) => {
          const i = d.order.indexOf(l.target ?? null),
            kind = l.sticker ? 'Sticker' : l.ink ? 'Vẽ' : l.label ? 'Chữ' : 'Ảnh';
          return (
            <Drag
              key={l.id}
              value={'layer:' + l.id}
              drop={(v) => {
                const prev = d.layers.find((q) => 'layer:' + q.id === v);
                if (prev && prev.target === l.target) a.sort(prev.id, d.layers.indexOf(l));
              }}
            >
              <View
                style={[
                  ui.line,
                  {
                    backgroundColor: selected.includes(l) ? palette.rose : palette.canvas,
                    borderRadius: 12,
                    padding: 6,
                  },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={'Chọn lớp ' + l.name}
                  style={[ui.line, { flex: 1, minHeight: 44 }]}
                  onPress={() => a.select([l.id])}
                >
                  {l.sticker ? <Stamp a={a} id={l.sticker} width={40} /> : <LayerIcon a={a} layer={l} />}
                  <View style={{ flex: 1 }}>
                    <Text style={ui.label}>{l.name}</Text>
                    <Note>
                      {kind} · {l.target ? (i < 0 ? 'Khay' : 'Ô ' + (i + 1)) : 'Tờ'}
                      {l.hidden ? ' · Ẩn' : ''}
                      {l.locked ? ' · Khóa' : ''}
                      {l.template ? ' · Mẫu' : ''}
                    </Note>
                  </View>
                </Pressable>
                <Tag
                  name={'Chọn thêm ' + l.name}
                  tiny
                  icon={selected.includes(l) ? 'check' : 'add'}
                  run={() =>
                    a.select(
                      a.selection.includes(l.id) ? a.selection.filter((id) => id !== l.id) : [...a.selection, l.id],
                    )
                  }
                />
              </View>
            </Drag>
          );
        })}
      <Row>
        <Tag name="Khóa tất cả" run={() => a.patch({ layers: d.layers.map((l) => ({ ...l, locked: true })) })} />
        <Tag name="Mở khóa tất cả" run={() => a.patch({ layers: d.layers.map((l) => ({ ...l, locked: false })) })} />
        <Tag
          name="Xóa trang trí"
          run={() => {
            a.patch({ layers: [], trim: undefined });
            a.select([]);
          }}
        />
        <Tag name="Bắt đầu lại" run={a.startOver} />
      </Row>
    </>
  );
}
