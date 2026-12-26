import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { authStorage } from '../../adapters/auth-storage';
import { Art, Choices, Note, Paint, Row, Slider, Tag, Tile, ui } from './controls';
import type { Desk } from './desk';
import { pens } from './document';
import type { Label } from './document';
import { Drag } from './drag';
import { library, slug, stickers, themes } from './stickers';
import { applyRecipe, dates, fonts, patterns, recipes, trims } from './styles';

const key = 'krankt.art.favorites.1';
export function Stickers({ a }: { a: Desk }) {
  const [query, search] = useState(''),
    [group, choose] = useState('Tất cả'),
    [page, go] = useState(0);
  const [favorite, star] = useState<string[]>([]),
    [error, warn] = useState(false);
  const pending = useRef(Promise.resolve());
  useEffect(() => {
    let live = true;
    pending.current = Promise.resolve()
      .then(() => authStorage.getItem(key))
      .then((raw) => {
        const ids = JSON.parse(raw ?? '[]');
        if (live && Array.isArray(ids)) star(ids.filter((id) => library.has(id)));
      })
      .catch(() => warn(true));
    return () => {
      live = false;
    };
  }, []);
  function toggle(id: string) {
    const next = favorite.includes(id) ? favorite.filter((v) => v !== id) : [id, ...favorite];
    star(next);
    pending.current = pending.current
      .then(() => authStorage.setItem(key, JSON.stringify(next)))
      .catch(() => warn(true));
  }
  const recent = a.assets.recent ?? [];
  const items = (group === 'Gần đây' ? recent.map((id) => library.get(id)!) : stickers).filter(
    (s) =>
      (group === 'Tất cả' ||
        group === 'Gần đây' ||
        group === s.group ||
        (group === 'Yêu thích' && favorite.includes(s.id))) &&
      s.keywords.includes(slug(query)),
  );
  const pos = Math.min(page, Math.max(0, Math.ceil(items.length / 15) - 1));
  const id = a.layer?.sticker;
  return (
    <>
      <TextInput
        accessibilityLabel="Tìm sticker"
        placeholder="Tìm sticker, ví dụ tai thỏ"
        value={query}
        onChangeText={(v) => {
          search(v);
          go(0);
        }}
        style={ui.field}
      />
      <ScrollView horizontal keyboardShouldPersistTaps="handled" contentContainerStyle={ui.line}>
        {['Tất cả', 'Yêu thích', 'Gần đây', ...themes].map((v) => (
          <Tag
            key={v}
            name={v}
            on={group === v}
            run={() => {
              choose(v);
              go(0);
              search('');
            }}
          />
        ))}
      </ScrollView>
      <Row>
        <Tag name="Tải sticker cá nhân" icon="add" run={() => void a.upload()} />
        {id && (
          <Tag
            icon="favorite"
            on={favorite.includes(id)}
            name={favorite.includes(id) ? 'Bỏ thích' : 'Thêm yêu thích'}
            run={() => toggle(id)}
          />
        )}
      </Row>
      {error && <Note>Bộ nhớ tùy chọn không khả dụng. Bạn vẫn có thể xuất ảnh.</Note>}
      <Note>
        {items.length
          ? items.length + ' mẫu · Chạm để thêm, kéo để đặt. Chụm hai ngón để thu phóng.'
          : 'Chưa có sticker phù hợp. Thử chọn Tất cả.'}
      </Note>
      <Row>
        {items.slice(pos * 15, pos * 15 + 15).map((art) => (
          <Drag key={art.id} value={'art:' + art.id}>
            <Tile name={art.name} on={id === art.id} run={() => a.sticker(art.id)}>
              <Stamp a={a} id={art.id} />
            </Tile>
          </Drag>
        ))}
      </Row>
      {items.length > 15 && (
        <Row>
          <Tag name="Trang trước" disabled={!pos} run={() => go(pos - 1)} />
          <Note>
            {pos + 1} / {Math.ceil(items.length / 15)}
          </Note>
          <Tag name="Trang sau" disabled={(pos + 1) * 15 >= items.length} run={() => go(pos + 1)} />
        </Row>
      )}
    </>
  );
}
export function Stamp({ a, id, trim, width }: { a: Desk; id: string; trim?: number; width?: number }) {
  const engine = a.engine;
  const uri = useMemo(() => engine.thumbnail(id, trim), [engine, id, trim]);
  return <Art uri={uri} width={width} />;
}
export function Letters({ a }: { a: Desk }) {
  const l = a.layer,
    t = l?.label;
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [format, set] = useState(0),
    options = dates(a.stamp);
  useEffect(() => {
    if (a.focusText) input.current?.focus();
  }, [a.focusText]);
  const edit = (part: Partial<Label>, k?: string) => {
    if (t) a.edit({ label: { ...t, ...part } }, k);
  };
  return (
    <>
      {t && !l?.locked && (
        <>
          <TextInput
            accessibilityLabel="Nội dung chữ"
            ref={input}
            style={[ui.field, { minHeight: 80 }]}
            multiline
            maxLength={500}
            value={t.text}
            onChangeText={(text) => edit({ text }, 'text')}
            onBlur={a.finishBatch}
          />
          <Choices items={fonts} value={fonts[t.face]} choose={(_, face) => edit({ face })} />
          <Choices
            items={['Trái', 'Giữa', 'Phải']}
            value={['Trái', 'Giữa', 'Phải'][t.align]}
            choose={(_, align) => edit({ align })}
          />
          <Slider name="Cỡ chữ" min={2} max={22} value={t.size} change={(size) => edit({ size }, 'size')} />
          <Paint a={a} name="Màu chữ" value={l!.color} change={(color) => a.edit({ color })} />
          <Slider
            name="Giãn dòng"
            min={1.1}
            max={2.5}
            step={0.01}
            value={t.leading}
            change={(leading) => edit({ leading }, 'leading')}
          />
          <Slider
            name="Giãn ký tự"
            min={-1}
            max={14}
            value={t.tracking}
            change={(tracking) => edit({ tracking }, 'tracking')}
          />
          <Paint a={a} name="Nền chữ" value={t.bg} change={(bg) => edit({ bg })} />
          <Tag name="Gỡ nền chữ" run={() => edit({ bg: '' })} />
          <Slider name="Đệm" max={30} value={t.pad} change={(pad) => edit({ pad }, 'padding')} />
          <Slider name="Bo góc nhãn" max={50} value={t.round} change={(round) => edit({ round }, 'round')} />
        </>
      )}
      <Tag name="Thêm chữ" icon="add" main run={() => a.addText('Kỷ niệm')} />
      <Row>
        {[
          'Mãi là bạn nhé',
          'Hôm nay đi trốn',
          'Một ngày thật vui',
          'Our little moment',
          'Besties',
          'Class of ' + new Date(a.stamp).getFullYear(),
          'Happy Birthday',
          'Tên nhóm',
          'Sự kiện',
          'Địa điểm',
          'Chữ ký',
        ].map((s, i) => (
          <Tag key={s} name={s} run={() => a.addText(s, i % 8)} />
        ))}
        <Tag name="Bong bóng" run={() => a.addText('Xin chào', 3, { bubble: true })} />
        <Tag name="Giấy ghi chú" run={() => a.addText('Hẹn nhau lần sau!', 2, { bg: '#FFF0AD' })} />
      </Row>
      <Text style={ui.label}>Ngày chụp</Text>
      <Choices items={options} value={options[format]} choose={(_, i) => set(i)} />
      <Row>
        {['Máy ảnh', 'Nhật ký', 'Kỷ niệm', 'Bưu thiếp', 'Ruy băng', 'Hẹn hò'].map((name, i) => (
          <Tag
            key={name}
            name={name}
            run={() =>
              a.addText(options[format], [5, 2, 1, 4, 6, 3][i], {
                bg: ['#FFCE60', '#FFFFDF', '#F9DCEA', '#B5E5FF', '#FFFFFF', '#FFC1CB'][i],
                size: 5,
                pad: 5 + i,
                round: i * 6,
              })
            }
          />
        ))}
      </Row>
    </>
  );
}
export function Drawing({ a }: { a: Desk }) {
  const b = a.brush;
  return (
    <>
      <Note>Kéo trên giấy để vẽ. Tẩy chỉ tác động đến nét đang chọn. Chọn lại nét ở mục Lớp.</Note>
      <Choices items={pens} value={b.pen} choose={(pen) => a.setBrush({ ...b, pen })} />
      <Slider
        name="Cỡ bút"
        min={2}
        max={100}
        value={b.thickness}
        change={(thickness) => a.setBrush({ ...b, thickness })}
      />
      <Slider name="Độ đậm" min={1} value={b.opacity} change={(opacity) => a.setBrush({ ...b, opacity })} />
      <Paint a={a} value={b.color} change={(color) => a.setBrush({ ...b, color })} />
      <Tag
        name="Xóa tất cả nét vẽ"
        run={() => {
          a.patch({ layers: a.d.layers.filter((l) => !l.ink) });
          a.select([]);
        }}
      />
    </>
  );
}
export function Frames({ a }: { a: Desk }) {
  return (
    <>
      <Row>
        {a.size.classic && <Tag name="Khung thư viện" run={() => a.openFrames(true)} main />}
        <Tag name="Gỡ khung" run={() => a.patch({ trim: undefined, frame: undefined })} />
      </Row>
      {!a.size.classic && <Note>Chọn bố cục dọc 2, 3, 4 hoặc lưới 6 ảnh để dùng thêm khung thư viện.</Note>}
      {trims.map(
        ({ name, group }, i) =>
          i % 3 === 0 && (
            <View style={ui.group} key={name}>
              <Text style={ui.label}>{group}</Text>
              <Row>
                {trims.slice(i, i + 3).map((v, j) => (
                  <Tile
                    key={v.name}
                    name={v.name}
                    on={a.d.trim === i + j}
                    run={() => a.patch({ trim: i + j, frame: undefined })}
                  >
                    <Stamp a={a} id="" trim={i + j} />
                  </Tile>
                ))}
              </Row>
            </View>
          ),
      )}
    </>
  );
}
export function Paper({ a }: { a: Desk }) {
  if (a.d.frame)
    return (
      <>
        <Note>Khung thư viện đã có nền và ô cố định.</Note>
        <Tag name="Gỡ khung" run={() => a.patch({ frame: undefined })} />
      </>
    );
  const paper = a.d.paper;
  const update = (part: Partial<typeof paper>, k?: string) => a.patch({ paper: { ...paper, ...part } }, k);
  return (
    <>
      <Choices items={patterns} value={paper.pattern} choose={(pattern) => update({ pattern, image: undefined })} />
      <Tag name="Tải ảnh nền cá nhân" run={() => void a.upload(true)} />
      <Paint a={a} name="Màu giấy" value={paper.color} change={(color) => update({ color })} />
      <Paint a={a} name="Họa tiết" value={paper.accent} change={(accent) => update({ accent })} />
      <Slider name="Độ đậm họa tiết" value={paper.strength} change={(strength) => update({ strength }, 'pattern')} />
      <Slider name="Kích thước" min={32} max={200} value={paper.size} change={(size) => update({ size }, 'size')} />
      <Slider
        name="Hướng gradient"
        max={360}
        value={paper.direction}
        change={(direction) => update({ direction }, 'direction')}
      />
    </>
  );
}
function Mini({ a, i }: { a: Desk; i: number }) {
  const [uri, set] = useState('');
  const { base, engine, assets } = a;
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void engine
        .render(applyRecipe({ ...base, layers: [], order: base.order.map(() => null) }, i), [], assets, {
          scale: 0.075,
          signal: controller.signal,
        })
        .then((res) => {
          if (typeof res === 'string' && !controller.signal.aborted) set(res);
        })
        .catch(() => {});
    }, i * 24);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [i, base, engine, assets]);
  return uri ? <Art uri={uri} height={102} /> : <Note>Đang tải…</Note>;
}
export function Templates({ a }: { a: Desk }) {
  function pick(i: number, replace = a.replace) {
    a.select([]);
    a.setMode('recipe');
    a.tryRecipe(i);
    a.preview(applyRecipe(a.base, i, replace));
  }
  return (
    <>
      <Note>Thử mẫu trên ảnh hiện tại. Các chỉnh sửa thủ công và màu ảnh được giữ lại.</Note>
      <Tag
        name="Thay trang trí mẫu trước"
        on={a.replace}
        run={() => {
          a.replacePrevious(!a.replace);
          if (a.tried !== undefined) pick(a.tried, !a.replace);
        }}
      />
      <Row>
        {recipes.map(([name], i) => (
          <Tile key={name} name={name} on={a.tried === i} run={() => pick(i)}>
            <Mini a={a} i={i} />
          </Tile>
        ))}
      </Row>
    </>
  );
}
