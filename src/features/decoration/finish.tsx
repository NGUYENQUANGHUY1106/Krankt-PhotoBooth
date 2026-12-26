import { Image } from 'expo-image';
import { File, Paths } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, Text, View } from 'react-native';
import { prepareLocalImage } from '../../adapters/media-save';
import { removeTemporaryImage } from '../../adapters/local-image';
import { palette, type } from '../../theme/tokens';
import type { PreparedLocalImage } from '../../types/local-image-save';
import { Choices, Note, Row, Tag, ui } from './controls';
import type { Desk } from './desk';
import type { Format } from './render';

function filename(slot: number | undefined, format: Format) {
  const d = new Date(),
    pad = (n: number) => String(n).padStart(2, '0');
  return (
    'PhotoBooth_' +
    d.getFullYear() +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    '_' +
    pad(d.getHours()) +
    pad(d.getMinutes()) +
    pad(d.getSeconds()) +
    '_' +
    pad(slot === undefined ? 1 : slot + 1) +
    '.' +
    format
  );
}
type Output = { uri: string; file: PreparedLocalImage; size: string };
export function Finish({ a, end }: { a: Desk; end: () => void }) {
  const [format, set] = useState<Format>('png'),
    [slot, place] = useState<number>();
  const { d, engine, studio, assets } = a;
  const [busy, working] = useState(false),
    [message, tell] = useState(''),
    [attempt, retry] = useState(0);
  const [output, result] = useState<Output>();
  const task = useRef<AbortController | null>(null),
    saving = useRef(false);
  useEffect(() => {
    const op = new AbortController();
    task.current = op;
    const signal = op.signal;
    let file: PreparedLocalImage | undefined, temp: File | undefined;

    const timer = setTimeout(() => {
      void engine
        .render(d, studio.captures, assets, { format, slot, signal })
        .then((image) => {
          if (signal.aborted || typeof image === 'string') return;
          const name = filename(slot, format);
          file = prepareLocalImage(image.bytes, name, image.mime);
          let uri = file.uri;
          if (!uri) {
            temp = new File(Paths.cache, Date.now() + '-' + name);
            temp.create();
            temp.write(image.bytes);
            uri = temp.uri;
          }
          result({
            file,
            uri,
            size: image.width + ' × ' + image.height + ' px · ' + Math.ceil(image.bytes.length / 1024) + ' KB',
          });
        })
        .catch(() => {
          if (!signal.aborted)
            tell(
              d.order.includes(null)
                ? 'Hãy bổ sung ảnh vào ô trống.'
                : 'Không thể tạo tệp. Kiểm tra hình, chữ và bộ nhớ rồi thử PNG.',
            );
        });
    }, 40);
    return () => {
      clearTimeout(timer);
      op.abort();
      file?.dispose();
      if (temp) removeTemporaryImage(temp.uri);
    };
  }, [d, format, slot, attempt, engine, studio.captures, assets]);
  async function save() {
    const signal = task.current?.signal;
    if (!output || saving.current || signal?.aborted) return;
    saving.current = true;
    working(true);
    try {
      const status = await output.file.save(signal);
      if (!signal?.aborted)
        tell(
          status === 'saved'
            ? 'Đã lưu vào thư viện.'
            : status === 'download-requested'
              ? 'Đã gửi yêu cầu tải. Kiểm tra mục tải xuống.'
              : 'Dùng Mở ảnh để lưu qua trình duyệt.',
        );
    } catch {
      if (!signal?.aborted) tell('Chưa thể lưu. Kiểm tra quyền thư viện và bộ nhớ rồi thử lại.');
    } finally {
      saving.current = false;
      working(false);
    }
  }
  function reset() {
    tell('');
    result(undefined);
  }
  const choices = ['Toàn tờ', ...d.order.map((_, i) => 'Ô ' + (i + 1))];
  return (
    <>
      <View style={[ui.line, { padding: 10, justifyContent: 'space-between' }]}>
        <Tag name="Sửa tiếp" icon="arrow_back" disabled={busy} run={() => a.show('edit')} />
        <Tag name="Kết thúc phiên" disabled={busy} run={end} />
      </View>
      <View style={{ flex: 1, backgroundColor: palette.linen, padding: 16 }}>
        {output ? (
          <Image
            testID="finished-sheet"
            source={{ uri: output.uri }}
            cachePolicy="none"
            contentFit="contain"
            style={{ flex: 1 }}
          />
        ) : (
          !message && <ActivityIndicator style={{ flex: 1 }} />
        )}
      </View>
      <ScrollView
        style={{ flexGrow: 0, maxHeight: '40%' }}
        contentContainerStyle={[ui.group, { padding: 12, alignItems: 'center' }]}
      >
        {!busy && (
          <>
            <Choices
              items={choices}
              value={choices[slot === undefined ? 0 : slot + 1]}
              choose={(_, i) => {
                if (i !== (slot === undefined ? 0 : slot + 1)) {
                  reset();
                  place(i === 0 ? undefined : i - 1);
                }
              }}
            />
            <Choices
              items={Platform.OS === 'web' ? ['PNG', 'JPG', 'WebP'] : ['PNG', 'JPG']}
              value={format === 'webp' ? 'WebP' : format.toUpperCase()}
              choose={(v) => {
                if (v.toLowerCase() !== format) {
                  reset();
                  set(v.toLowerCase() as Format);
                }
              }}
            />
          </>
        )}
        {slot !== undefined && (
          <Note>Ảnh riêng gồm phần cắt, màu và lớp gắn vào ô. Trang trí toàn tờ chỉ có trong bản ghép.</Note>
        )}
        {format === 'jpg' && <Note>JPEG 95% · Nền phẳng theo màu giấy</Note>}
        {message && (
          <Text accessibilityLiveRegion="polite" style={ui.label}>
            {message}
          </Text>
        )}
        {output ? (
          <>
            <Text style={type.label}>{output.size}</Text>
            <Row>
              <Tag name={Platform.OS === 'web' ? 'Tải ảnh' : 'Lưu ảnh'} main disabled={busy} run={() => void save()} />
              {output.file.open && <Tag name="Mở ảnh" run={output.file.open} />}
            </Row>
          </>
        ) : message ? (
          <Tag
            name="Thử lại"
            run={() => {
              reset();
              retry((n) => n + 1);
            }}
          />
        ) : (
          <Note>Đang tạo tệp…</Note>
        )}
      </ScrollView>
    </>
  );
}
