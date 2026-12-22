import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../../components/actions';
import { FrameCard, LayoutCard } from '../../components/cards';
import { EmptyState, ErrorState, Loading, Modal } from '../../components/feedback';
import { Input } from '../../components/fields';
import { useLayout } from '../../components/layout';
import { prefetchFrameThumbnails } from '../../lib/frame-images';
import { palette, radius, spacing, type } from '../../theme/tokens';
import { useAuth } from '../auth/session';
import { CatalogPage } from './catalog-page';
import { useStudio } from './catalog-provider';
import { catalogFilters, layoutIds, layoutIdSchema, layouts, readCategories, readFrames, readSnapshot } from './catalog-data';
import type { CatalogFrame, LayoutId } from './catalog-data';

const desktopHero = require('../../../design/stitch/media/hero-desktop.jpg');
const mobileHero = require('../../../design/stitch/media/hero-mobile.jpg');

function Heading({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="header" aria-level={1} style={styles.title}>{children}</Text>;
}

function useCatalog(params: Parameters<typeof readFrames>[1], enabled = true) {
  const { client, session } = useAuth();
  const filter = catalogFilters(params);
  return useQuery({
    queryKey: ['frames', session?.user.id, filter],
    enabled: enabled && Boolean(client && session),
    queryFn: ({ signal }) => {
      if (!client) throw new Error('Catalog client unavailable');
      return readFrames(client, filter, signal);
    },
  });
}

function FrameThumbnail({ frame, detail = false }: { frame: CatalogFrame; detail?: boolean }) {
  const [fallback, setFallback] = useState(false);
  const [failed, setFailed] = useState(false);
  const image = (fallback ? frame.images?.fallback : frame.images?.primary)?.thumbnail;
  if (!image || failed) return <Text style={styles.copy}>Ảnh khung chưa tải được</Text>;
  return <Image source={image} contentFit="contain"
    loading={detail ? 'eager' : 'lazy'} cachePolicy="memory-disk"
    accessibilityLabel={`Ảnh khung ${frame.name}`} style={detail ? styles.previewImage : styles.thumbnail}
    onError={() => {
      if (!fallback && frame.images?.fallback) setFallback(true);
      else setFailed(true);
    }} />;
}

function FrameTiles({ frames, onPick, selected }: {
  frames: CatalogFrame[]; onPick: (frame: CatalogFrame) => void; selected?: string;
}) {
  const { tablet } = useLayout();
  return <View style={styles.grid}>{frames.map((frame) => <View key={frame.version.id} style={[styles.tile, tablet && styles.wideTile]}>
    <FrameCard title={frame.name} detail={frame.category.name} selected={selected === frame.version.id}
      preview={<FrameThumbnail frame={frame} />} onPress={() => onPick(frame)} />
  </View>)}</View>;
}

export function CatalogHome() {
  const router = useRouter();
  const { desktop } = useLayout();
  const selectedLayout = useStudio((state) => state.layout);
  const selectedFrame = useStudio((state) => state.frame);
  const featured = useCatalog({ page: 0, size: 4 });
  return <CatalogPage>
    <View style={[styles.hero, desktop && styles.heroDesktop]}>
      <View style={styles.heroCopy}>
        <Text accessibilityRole="header" aria-level={1} style={[desktop ? type.display : type.displaySmall, styles.ink]}>
          Mỗi khoảnh khắc nhỏ đều đáng giữ lại.
        </Text>
        <Text style={styles.copy}>Chọn bố cục, tìm khung yêu thích và chụp ảnh cùng bạn bè.</Text>
        <Button label="Bắt đầu chụp" icon="photo_camera" onPress={() => router.push('/studio/layout')} />
        {selectedLayout && <Button label={selectedFrame ? 'Tiếp tục với khung đã chọn' : 'Tiếp tục với bố cục đã chọn'} variant="secondary"
          onPress={() => router.push('/studio/ready')} />}
        <Button label="Khám phá khung" variant="secondary" onPress={() => router.push('/studio/frames')} />
      </View>
      <Image source={desktop ? desktopHero : mobileHero} style={[styles.heroImage, desktop && styles.heroImageDesktop]}
        contentFit="cover" accessible={false} />
    </View>
    <Text accessibilityRole="header" style={styles.sectionTitle}>Bắt đầu nhanh</Text>
    <View style={styles.grid}>{(['four', 'six', 'two'] as const).map((id) => <View style={styles.quickTile} key={id}>
      <LayoutCard count={layouts[id].count} title={layouts[id].label} selected={false}
        onPress={() => router.push({ pathname: '/studio/layout', params: { layout: id } })} />
    </View>)}</View>
    <Text accessibilityRole="header" style={styles.sectionTitle}>Khung nổi bật</Text>
    {featured.isPending && <Loading label="Đang tải khung" />}
    {featured.isError && <ErrorState title="Chưa tải được khung" actionLabel="Thử lại" onAction={() => void featured.refetch()} />}
    {featured.data && (featured.data.rows.length ? <FrameTiles frames={featured.data.rows}
      onPick={(frame) => router.push({ pathname: '/studio/frames', params: { frame: frame.id } })} /> :
      <EmptyState title="Chưa có khung nổi bật" />)}
    <Button label="Xem cách chụp" variant="tertiary" onPress={() => router.push('/guide')} />
  </CatalogPage>;
}

export function LayoutPicker() {
  const router = useRouter();
  const { tablet } = useLayout();
  const params = useLocalSearchParams<{ layout?: string }>();
  const suggested = layoutIdSchema.safeParse(params.layout);
  const current = useStudio((session) => session.layout);
  const choose = useStudio((session) => session.chooseLayout);
  const chooseSetup = useStudio((session) => session.chooseSetup);
  const [picked, setPicked] = useState<LayoutId>(suggested.data ?? current ?? 'four');
  const [confirm, setConfirm] = useState<'plain' | 'frames'>();
  const next = (action: 'plain' | 'frames', confirmed = false) => {
    const ready = action === 'plain' ? chooseSetup(picked, undefined, confirmed) : choose(picked, confirmed);
    if (!ready) { setConfirm(action); return; }
    setConfirm(undefined);
    if (action === 'plain') router.push('/studio/camera');
    else router.push({ pathname: '/studio/frames', params: { mode: 'select' } });
  };

  return <CatalogPage>
    <Heading>Chọn bố cục ảnh</Heading>
    <Text style={styles.copy}>Chọn số ảnh và kiểu ghép cho phiên Photobooth.</Text>
    <View style={styles.grid}>{layoutIds.map((id) => <View key={id} style={[styles.tile, tablet && styles.wideTile]}>
      <LayoutCard count={layouts[id].count} title={`${layouts[id].label} · ${layouts[id].count} ảnh`}
        selected={picked === id} onPress={() => setPicked(id)} />
      <Text style={styles.layoutSize}>{layouts[id].width} × {layouts[id].height} px</Text>
    </View>)}</View>
    <Button label="Chụp không khung" icon="photo_camera" onPress={() => next('plain')} />
    <Button label="Tiếp tục chọn khung" variant="secondary" onPress={() => next('frames')} />
    <Button label="Về trang chủ" variant="tertiary" onPress={() => router.push('/home')} />
    {confirm && <Modal visible title="Bắt đầu phiên mới?" onClose={() => setConfirm(undefined)}>
      <Text style={styles.copy}>Tiếp tục sẽ xóa các ảnh tạm đã chụp trong phiên hiện tại.</Text>
      <Button label="Đặt lại và tiếp tục" onPress={() => next(confirm, true)} />
      <Button label="Giữ phiên hiện tại" variant="secondary" onPress={() => setConfirm(undefined)} />
    </Modal>}
  </CatalogPage>;
}

function FrameDetail({ frame, onClose, selecting, layout }: {
  frame: CatalogFrame; onClose: () => void; selecting: boolean; layout?: LayoutId;
}) {
  const router = useRouter();
  const { client } = useAuth();
  const accept = useStudio((state) => state.chooseSetup);
  const hasCaptures = useStudio((state) => state.captures.length > 0);
  const operation = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => () => operation.current?.abort(), []);
  async function pick(confirmed = false) {
    if (operation.current || !client || (selecting && frame.layout_id !== layout)) return;
    if (hasCaptures && !confirmed) { setConfirm(true); return; }
    const guard = new AbortController();
    operation.current = guard;
    setBusy(true);
    setError(false);
    try {
      const snapshot = await readSnapshot(client, frame, frame.layout_id, guard.signal);
      if (guard.signal.aborted) return;
      if (!accept(frame.layout_id, snapshot, confirmed)) throw new Error('Incompatible layout');
      onClose();
      router.push('/studio/camera');
    } catch {
      if (!guard.signal.aborted) setError(true);
    } finally {
      operation.current = null;
      if (!guard.signal.aborted) setBusy(false);
    }
  }

  return <Modal visible title={frame.name} onClose={onClose}>
    <View style={styles.previewSurface}><FrameThumbnail frame={frame} detail /></View>
    <Text style={styles.copy}>{frame.category.name} · {layouts[frame.layout_id].label}</Text>
    {error && <Text accessibilityRole="alert" style={styles.warning}>Khung đã đổi hoặc chưa tải được. Hãy làm mới thư viện và thử lại.</Text>}
    {confirm && <Text style={styles.copy}>Dùng khung này sẽ bắt đầu phiên mới và xóa các ảnh tạm đã chụp.</Text>}
    <Button label={confirm ? 'Xóa ảnh tạm và dùng khung này' : 'Dùng khung này'}
      disabled={!frame.images || (selecting && frame.layout_id !== layout)} loading={busy} onPress={() => void pick(confirm)} />
    {confirm && <Button label="Giữ phiên hiện tại" variant="secondary" disabled={busy} onPress={() => setConfirm(false)} />}
  </Modal>;
}

export function FrameLibrary() {
  const { mode, frame } = useLocalSearchParams<{ mode?: string; frame?: string }>();
  return <FrameLibraryContent key={`${mode ?? ''}/${frame ?? ''}`} selecting={mode === 'select'} frameParam={frame} />;
}

function FrameLibraryContent({ selecting, frameParam }: { selecting: boolean; frameParam?: string }) {
  const router = useRouter();
  const current = useStudio((state) => state.layout);
  const selected = useStudio((state) => state.frame?.frameVersionId);
  const auth = useAuth();
  const [category, setCategory] = useState<string>();
  const [filterLayout, setFilterLayout] = useState<LayoutId>();
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<CatalogFrame>();
  const [dismissed, setDismissed] = useState(false);
  const layout = selecting ? current : filterLayout;

  useEffect(() => {
    if (text === search) return;
    const timer = setTimeout(() => { setSearch(text); setPage(0); }, 250);
    return () => clearTimeout(timer);
  }, [text, search]);
  const categories = useQuery({
    queryKey: ['categories', auth.session?.user.id], enabled: Boolean(auth.client),
    queryFn: ({ signal }) => {
      if (!auth.client) throw new Error('Catalog client unavailable');
      return readCategories(auth.client, signal);
    },
  });
  const frames = useCatalog({ layout, category, search, page });
  const frameId = typeof frameParam === 'string' && /^[0-9a-f-]{36}$/i.test(frameParam) ? frameParam : undefined;
  const link = useCatalog({ id: frameId, layout, page: 0, size: 1 }, Boolean(frameId && !dismissed));
  const linked = frameId && !dismissed ? link.data?.rows[0] : undefined;
  const detail = open ?? linked;
  const rows = frames.data?.rows;
  useEffect(() => {
    if (rows) void prefetchFrameThumbnails(rows.flatMap((frame) => frame.images ? [frame.images.primary] : []));
  }, [rows]);
  if (selecting && !current) return <Redirect href="/studio/layout" />;

  function clear() { setText(''); setSearch(''); setCategory(undefined); setFilterLayout(undefined); setPage(0); }

  return <CatalogPage>
    <Heading>{selecting ? 'Chọn khung ảnh' : 'Khám phá khung ảnh'}</Heading>
    {selecting && current && <Button label={`Đổi bố cục · ${layouts[current].label}`}
      variant="secondary" onPress={() => router.push('/studio/layout')} />}
    {selecting && <Button label="Về bố cục để chụp không khung" variant="tertiary" onPress={() => router.push('/studio/layout')} />}
    <Input label="Tìm khung" variant="search" value={text} onChangeText={setText} placeholder="Tên hoặc mã khung" />
    <View style={styles.actions}>
      <Button label="Tất cả nhóm" variant={category ? 'secondary' : 'primary'}
        onPress={() => { setCategory(undefined); setPage(0); }} />
      {categories.data?.map((item) => <Button key={item.id} label={item.name} variant={category === item.slug ? 'primary' : 'secondary'}
        onPress={() => { setCategory(item.slug); setPage(0); }} />)}
    </View>
    {!selecting && <View style={styles.actions}>
      <Button label="Mọi bố cục" variant={filterLayout ? 'secondary' : 'primary'}
        onPress={() => { setFilterLayout(undefined); setPage(0); }} />
      {layoutIds.map((id) => <Button key={id} label={layouts[id].label} variant={filterLayout === id ? 'primary' : 'secondary'}
        onPress={() => { setFilterLayout(id); setPage(0); }} />)}
    </View>}
    {categories.isError && <ErrorState title="Chưa tải được nhóm khung" actionLabel="Thử lại" onAction={() => void categories.refetch()} />}
    {frames.isPending ? <Loading label="Đang tải thư viện" /> : frames.isError ? (
      <ErrorState title="Chưa tải được thư viện" actionLabel="Thử lại" onAction={() => void frames.refetch()} />
    ) : rows?.length ? <FrameTiles frames={rows} selected={selected} onPick={(frame) => { setDismissed(true); setOpen(frame); }} /> :
      category || search || filterLayout || page ? <EmptyState title="Không tìm thấy khung"
        actionLabel={page ? 'Về trang đầu thư viện' : 'Xóa bộ lọc'} onAction={clear} /> :
        <EmptyState title="Chưa có khung phù hợp đã phát hành" actionLabel="Chọn bố cục để chụp không khung"
          onAction={() => router.push('/studio/layout')} />}
    <View style={styles.actions}>
      {page > 0 && <Button label="Trang trước" variant="secondary" onPress={() => setPage(page - 1)} />}
      {frames.data?.hasMore && <Button label="Trang sau" variant="secondary" onPress={() => setPage(page + 1)} />}
      <Button label="Làm mới thư viện" variant="tertiary" loading={frames.isFetching}
        onPress={() => { void categories.refetch(); void frames.refetch(); }} />
    </View>
    {detail && <FrameDetail key={detail.version.id} frame={detail} selecting={selecting} layout={layout}
      onClose={() => { setOpen(undefined); setDismissed(true); }} />}
  </CatalogPage>;
}

export function StudioReady() {
  const router = useRouter();
  const frame = useStudio((state) => state.frame);
  const layout = useStudio((state) => state.layout);
  if (!layout) return <Redirect href="/studio/layout" />;
  return <CatalogPage>
    <Heading>{frame ? 'Đã chọn khung' : 'Chụp không khung'}</Heading>
    <Text style={styles.copy}>{frame?.name ?? 'Không khung'} · {layouts[layout].label} · {layouts[layout].width} × {layouts[layout].height} px</Text>
    <Button label="Vào camera" icon="photo_camera" onPress={() => router.push('/studio/camera')} />
    <Button label="Đổi khung" onPress={() => router.push({ pathname: '/studio/frames', params: { mode: 'select' } })} />
  </CatalogPage>;
}

const styles = StyleSheet.create({
  hero: { gap: spacing.lg },
  heroDesktop: { flexDirection: 'row', alignItems: 'center' },
  heroCopy: { flex: 1, gap: spacing.md, minWidth: 0 },
  heroImage: { width: '100%', aspectRatio: 1.6, borderRadius: radius.lg, backgroundColor: palette.linen },
  heroImageDesktop: { width: '52%' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  quickTile: { flexBasis: 108, flexGrow: 1, minWidth: 0 },
  tile: { flexBasis: '42%', flexGrow: 1, maxWidth: 460, minWidth: 0 },
  wideTile: { flexBasis: '21%', maxWidth: 360 },
  title: { ...type.headline, color: palette.ink },
  ink: { color: palette.ink },
  sectionTitle: { ...type.headlineSmall, color: palette.ink },
  copy: { ...type.body, color: palette.muted },
  warning: { ...type.bodySmall, color: palette.error },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  layoutSize: { ...type.labelSmall, color: palette.muted, alignSelf: 'center', paddingTop: spacing.xs },
  thumbnail: { width: '100%', height: '100%' },
  previewSurface: { height: 240, backgroundColor: palette.linen, borderRadius: radius.base },
  previewImage: { flex: 1 },
});
