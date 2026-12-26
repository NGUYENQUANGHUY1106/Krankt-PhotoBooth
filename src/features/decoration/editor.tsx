import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Modal } from '../../components/feedback';
import { Icon } from '../../components/icon';
import { hasCompletePhotos } from '../../stores/studio-session';
import type { StudioSession } from '../../stores/studio-session';
import { palette, type } from '../../theme/tokens';
import { useStudio } from '../catalog/catalog-provider';
import { EditorFramePicker } from '../studio/editor-frame-picker';
import { Drawing, Frames, Letters, Paper, Stickers, Templates } from './art-panel';
import { Note, Tag, ui } from './controls';
import { home, tools, useDesk } from './desk';
import type { Desk } from './desk';
import { useShortcuts } from './drag';
import { Finish } from './finish';
import { ready } from './images';
import type { Engine } from './images';
import { Layers, Properties } from './layers';
import { fitZoom } from './operations';
import { Layouts, Photos, Tray } from './photos';
import { Stage } from './stage';

export default function Decoration() {
  const router = useRouter();
  const studio = useStudio((s) => s);
  const valid =
    !!studio.layout && studio.captures === studio.confirmedPhotos && hasCompletePhotos(studio.layout, studio.captures);
  const [engine, set] = useState<Engine>(),
    [failed, fail] = useState(false),
    [attempt, retry] = useState(0);
  useEffect(() => {
    if (!valid) return;
    let live = true,
      value: Engine | undefined;
    ready()
      .then((v) => {
        if (!live) v.close();
        else {
          value = v;
          set(v);
        }
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
      value?.close();
    };
  }, [valid, attempt]);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.paper }}>
      {valid && engine ? (
        <Workspace studio={studio} engine={engine} />
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, gap: 12 }}>
          {valid && !failed && <ActivityIndicator />}
          <Note>
            {!valid
              ? 'Chưa có bộ ảnh đã xác nhận.'
              : failed
                ? 'Không mở được trình sửa. Kiểm tra kết nối để tải phông chữ và bộ dựng hình.'
                : 'Đang chuẩn bị giấy và màu…'}
          </Note>
          {failed && (
            <Tag
              name="Thử lại"
              run={() => {
                fail(false);
                retry((n) => n + 1);
              }}
            />
          )}
          <Tag
            name={valid ? 'Quay lại' : 'Chọn bố cục'}
            run={() => (valid ? router.back() : router.replace('/studio/layout'))}
          />
        </View>
      )}
    </SafeAreaView>
  );
}
function Rail({ a, wide }: { a: Desk; wide: boolean }) {
  return (
    <ScrollView
      horizontal={!wide}
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0, width: wide ? 96 : '100%', backgroundColor: palette.paper }}
      contentContainerStyle={{ gap: 2, padding: 5 }}
    >
      {Object.entries(tools).map(([name, icon]) => {
        const active = a.tool === name,
          color = active ? palette.primary : palette.ink;
        return (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityLabel={name}
            accessibilityState={{ selected: active }}
            onPress={() => a.open(name)}
            style={({ pressed }) => ({
              width: wide ? 84 : 76,
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: wide ? 58 : 54,
              borderRadius: 16,
              gap: 2,
              backgroundColor: active || pressed ? palette.rose : 'transparent',
            })}
          >
            <Icon name={icon} color={color} size={22} />
            <Text style={[type.labelSmall, { color }]}>{name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
function Panel({ a, wide, height }: { a: Desk; wide: boolean; height: number }) {
  const tool = a.tool;
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const details = useRef(0);
  useEffect(() => {
    if (a.focusText && tool === 'Chữ') scroll.current?.scrollTo({ y: 0, animated: false });
  }, [a.focusText, tool]);
  const PanelBody =
    tool === 'Bố cục'
      ? Layouts
      : tool === 'Sticker'
        ? Stickers
        : tool === 'Chữ'
          ? Letters
          : tool === 'Vẽ'
            ? Drawing
            : tool === 'Lớp'
              ? Layers
              : tool === 'Khung'
                ? Frames
                : tool === 'Nền'
                  ? Paper
                  : tool === 'Mẫu'
                    ? Templates
                    : Photos;
  const properties = ['Lớp', 'Chữ', 'Sticker'].includes(tool) && a.layer;
  return (
    <View
      style={{
        width: wide ? 360 : '100%',
        height: wide ? '100%' : Math.max(94, Math.min(height * (a.expanded ? 0.45 : 0.26), 520)),
        backgroundColor: palette.paper,
        paddingHorizontal: 14,
      }}
    >
      <View style={[ui.line, { justifyContent: 'space-between', minHeight: 48 }]}>
        <Text style={[type.title, { color: palette.ink }]}>{a.mode === 'crop' ? 'Cắt ảnh' : tool}</Text>
        {a.mode ? (
          <View style={ui.line}>
            <Tag name="Hủy" run={a.cancel} />
            <Tag name={a.mode === 'crop' ? 'Xong' : 'Áp dụng'} run={a.confirm} main />
          </View>
        ) : (
          <>
            {properties && (
              <Tag
                name="Thuộc tính"
                tiny={!wide}
                icon="tune"
                run={() => scroll.current?.scrollTo({ y: details.current, animated: false })}
              />
            )}
            {properties && !properties.locked && <Tag name="Xóa lớp" tiny={!wide} icon="delete" run={a.erase} />}
            {!wide && <Tag name={a.expanded ? 'Thu gọn' : 'Mở rộng'} run={() => a.expand(!a.expanded)} />}
          </>
        )}
      </View>
      <ScrollView
        ref={scroll}
        key={tool + String(a.mode === 'crop')}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: 12, paddingVertical: 8, paddingBottom: 32 }}
      >
        <PanelBody a={a} />
        {properties && (
          <View
            onLayout={(e) => {
              details.current = e.nativeEvent.layout.y;
            }}
          >
            <Properties a={a} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}
function Workspace({ studio, engine }: { studio: StudioSession; engine: Engine }) {
  const a = useDesk(studio, engine);
  const { width, height } = useWindowDimensions();
  const wide = width >= 1000 || (width >= 760 && height < 540),
    compact = width < 660;
  const router = useRouter();
  const [ending, end] = useState(false);
  const [keyboard, setKeyboard] = useState(0);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKeyboard(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  useShortcuts(a);
  function finish() {
    if (a.d.order.includes(null)) {
      a.open('Ảnh');
      a.notify('Chọn ảnh ở khay rồi chạm vào ô trống.');
      return;
    }
    a.show('finish');
  }
  const header = (
    <View
      style={[
        ui.line,
        { padding: wide ? 12 : 5, justifyContent: 'space-between', borderBottomWidth: 1, borderColor: palette.border },
      ]}
    >
      {a.screen === 'preview' ? (
        <Tag name="Sửa tiếp" icon="arrow_back" run={() => a.show('edit')} />
      ) : (
        <>
          <Tag name="Quay lại" icon="arrow_back" tiny={compact} run={() => router.back()} />
          {!compact && (
            <View style={{ flex: 1, paddingLeft: 8 }}>
              <Text style={[type.subheading, { color: palette.ink }]}>Tự trang trí</Text>
              <Note>{a.saved}</Note>
            </View>
          )}
          <Tag name="Hoàn tác" tiny icon="undo" disabled={!a.history.past.length || !!a.mode} run={() => a.undo()} />
          <Tag
            name="Làm lại"
            tiny
            icon="redo"
            disabled={!a.history.future.length || !!a.mode}
            run={() => a.undo(true)}
          />
          <Tag
            name="Xem trước"
            icon="visibility"
            tiny={compact}
            disabled={!!a.mode}
            run={() => {
              a.pan(home);
              a.show('preview');
            }}
          />
        </>
      )}
      <Tag name="Hoàn tất" main disabled={!!a.mode} run={finish} />
    </View>
  );
  const panel = <Panel a={a} wide={wide} height={height - (Platform.OS === 'ios' ? keyboard : 0)} />;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      {a.screen === 'finish' ? (
        <Finish a={a} end={() => end(true)} />
      ) : (
        <>
          {header}
          {a.screen === 'preview' ? (
            <Stage a={a} />
          ) : (
            <>
              {a.notice !== '' && (
                <Pressable onPress={() => a.notify('')}>
                  <Text accessibilityLiveRegion="polite" style={[ui.note, { padding: 6, color: palette.primary }]}>
                    {a.notice} ×
                  </Text>
                </Pressable>
              )}
              <View style={{ flex: 1, overflow: 'hidden', flexDirection: wide ? 'row' : 'column' }}>
                {wide && <Rail a={a} wide />}
                <View style={{ flex: 1, minHeight: 80 }}>
                  <Stage a={a} />
                  <View style={[ui.line, { justifyContent: 'center', backgroundColor: palette.canvas, gap: 2 }]}>
                    <Tag
                      name="Thu nhỏ"
                      icon="remove"
                      tiny
                      run={() => a.pan({ ...a.view, z: fitZoom(a.view.z - 0.25) })}
                    />
                    <Tag name={Math.round(a.view.z * 100) + '% · Vừa'} run={() => a.pan(home)} />
                    <Tag
                      name="Phóng to"
                      tiny
                      icon="add"
                      run={() => a.pan({ ...a.view, z: fitZoom(a.view.z + 0.25) })}
                    />
                    <Tag name="Lưới" on={a.guides} run={() => a.guide(!a.guides)} />
                    <Tag name="Căn tự động" on={a.snap} run={() => a.magnet(!a.snap)} />
                    {width >= 1000 && (
                      <Text style={[ui.note, { paddingLeft: 8 }]}>
                        {a.size.width} × {a.size.height} px
                      </Text>
                    )}
                  </View>
                  {!keyboard && (height > 590 || wide) && <Tray a={a} />}
                </View>
                {panel}
                {!wide && !keyboard && <Rail a={a} wide={false} />}
              </View>
            </>
          )}
        </>
      )}
      {a.framePicker && a.size.classic && (
        <EditorFramePicker
          layout={a.size.classic}
          captures={studio.captures}
          close={() => a.openFrames(false)}
          onPick={(frame) => {
            if (frame) a.assets.frames.set(frame.frameVersionId, frame);
            a.patch({ frame: frame?.frameVersionId, trim: undefined });
          }}
        />
      )}
      {ending && (
        <Modal visible title="Kết thúc phiên?" onClose={() => end(false)}>
          <Note>Ảnh tạm và lịch sử chỉnh sửa sẽ bị xóa. Ảnh đã tải hoặc lưu trong thư viện vẫn được giữ.</Note>
          <Tag name="Tiếp tục sửa" run={() => end(false)} />
          <Tag
            name="Xóa phiên và chụp mới"
            main
            run={() => {
              studio.dispose();
              router.replace('/studio/layout');
            }}
          />
        </Modal>
      )}
    </KeyboardAvoidingView>
  );
}
