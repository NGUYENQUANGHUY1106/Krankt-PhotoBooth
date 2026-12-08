import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/actions';
import { FrameCard, LayoutCard } from '../../components/cards';
import { EmptyState, ErrorState, Loading, Modal } from '../../components/feedback';
import { Input } from '../../components/fields';
import { ResponsiveContainer, useLayout } from '../../components/layout';
import { Header, MobileNavigation } from '../../components/navigation';
import type { NavigationItem } from '../../components/navigation';
import { prefetchFrameThumbnails } from '../../lib/frame-images';
import { palette, radius, spacing, type } from '../../theme/tokens';
import { useAuth } from '../auth/session';
import { useStudio } from './catalog-provider';
import { catalogFilters, layoutIds, layoutIdSchema, layouts, readCategories, readFrames, readSnapshot } from './catalog-data';
import type { CatalogFrame, LayoutId } from './catalog-data';

const desktopHero = require('../../../design/stitch/media/hero-desktop.jpg');
const mobileHero = require('../../../design/stitch/media/hero-mobile.jpg');

function CatalogPage({ active, children }: { active: 'home' | 'frames' | 'studio'; children: ReactNode }) {
  const router = useRouter();
  const { tablet } = useLayout();
  const items: NavigationItem[] = [
    { label: 'Trang chủ', icon: 'home', active: active === 'home', onPress: () => router.push('/home') },
    { label: 'Khung ảnh', icon: 'filter_frames', active: active === 'frames', onPress: () => router.push('/studio/frames') },
    { label: 'Bố cục', icon: 'grid_view', active: active === 'studio', onPress: () => router.push('/studio/layout') },
    { label: 'Cài đặt tài khoản', icon: 'info', onPress: () => router.push('/settings') },
  ];
  return <SafeAreaView style={styles.page}>
    <Header items={tablet ? items : undefined} />
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
      <ResponsiveContainer style={styles.stack}>{children}</ResponsiveContainer>
    </ScrollView>
    {!tablet && <MobileNavigation items={items} />}
  </SafeAreaView>;
}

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
  const featured = useCatalog({ page: 0, size: 4 });
  return <CatalogPage active="home">
    <View style={[styles.hero, desktop && styles.heroDesktop]}>
      <View style={styles.heroCopy}>
        <Heading>Mỗi khoảnh khắc nhỏ đều đáng giữ lại.</Heading>
        <Text style={styles.copy}>Chọn bố cục, tìm khung yêu thích và chụp ảnh cùng bạn bè.</Text>
        <Button label="Bắt đầu chụp" icon="photo_camera" onPress={() => router.push('/studio/layout')} />
        <Button label="Khám phá khung" variant="secondary" onPress={() => router.push('/studio/frames')} />
      </View>
      <Image source={desktop ? desktopHero : mobileHero} style={[styles.heroImage, desktop && styles.heroImageDesktop]}
        contentFit="cover" accessible={false} />
    </View>
    <Text accessibilityRole="header" style={styles.sectionTitle}>Bắt đầu nhanh</Text>
    <View style={styles.grid}>{(['four', 'six', 'two'] as const).map((id) => <View style={styles.tile} key={id}>
      <LayoutCard count={layouts[id].count} title={layouts[id].label} selected={false}
        onPress={() => router.push({ pathname: '/studio/layout', params: { layout: id } })} />
    </View>)}</View>
    <Text accessibilityRole="header" style={styles.sectionTitle}>Khung nổi bật</Text>
    {featured.isPending && <Loading label="Đang tải khung" />}
    {featured.isError && <ErrorState title="Chưa tải được khung" actionLabel="Thử lại" onAction={() => void featured.refetch()} />}
    {featured.data && (featured.data.rows.length ? <FrameTiles frames={featured.data.rows}
      onPick={(frame) => router.push({ pathname: '/studio/frames', params: { frame: frame.id } })} /> :
      <EmptyState title="Chưa có khung nổi bật" />)}
  </CatalogPage>;
}

export function LayoutPicker() {
  const router = useRouter();
  const { tablet } = useLayout();
  const params = useLocalSearchParams<{ layout?: string; frame?: string }>();
  const suggested = layoutIdSchema.safeParse(params.layout);
  const current = useStudio((session) => session.layout);
  const choose = useStudio((session) => session.chooseLayout);
  const [picked, setPicked] = useState<LayoutId>(suggested.data ?? current ?? 'four');
  const [confirm, setConfirm] = useState(false);
  const next = (confirmed = false) => {
    if (!choose(picked, confirmed)) { setConfirm(true); return; }
    setConfirm(false);
    router.push({ pathname: '/studio/frames', params: params.frame ? { mode: 'select', frame: params.frame } : { mode: 'select' } });
  };

  return <CatalogPage active="studio">
    <Heading>Chọn bố cục ảnh</Heading>
    <Text style={styles.copy}>Chọn số ảnh và kiểu ghép cho phiên Photobooth.</Text>
    <View style={styles.grid}>{layoutIds.map((id) => <View key={id} style={[styles.tile, tablet && styles.wideTile]}>
      <LayoutCard count={layouts[id].count} title={`${layouts[id].label} · ${layouts[id].count} ảnh`}
        selected={picked === id} onPress={() => setPicked(id)} />
      <Text style={styles.layoutSize}>{layouts[id].width} × {layouts[id].height} px</Text>
    </View>)}</View>
    <Button label="Tiếp tục chọn khung" onPress={() => next()} />
    <Button label="Về trang chủ" variant="tertiary" onPress={() => router.push('/home')} />
    {confirm && <Modal visible title="Đổi bố cục?" onClose={() => setConfirm(false)}>
      <Text style={styles.copy}>Đổi bố cục sẽ đặt lại các ảnh đã chụp trong phiên hiện tại.</Text>
      <Button label="Đổi và đặt lại" onPress={() => next(true)} />
      <Button label="Giữ phiên hiện tại" variant="secondary" onPress={() => setConfirm(false)} />
    </Modal>}
  </CatalogPage>;
}

function FrameDetail({ frame, onClose, selecting, layout }: {
  frame: CatalogFrame; onClose: () => void; selecting: boolean; layout?: LayoutId;
}) {
  const router = useRouter();
  const { client } = useAuth();
  const accept = useStudio((state) => state.chooseFrame);
  const operation = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => () => operation.current?.abort(), []);
  async function pick() {
    if (operation.current) return;
    if (!selecting || !layout) {
      onClose();
      router.push({ pathname: '/studio/layout', params: { layout: frame.layout_id, frame: frame.id } });
      return;
    }
    if (!client || frame.layout_id !== layout) return;
    const guard = new AbortController();
    operation.current = guard;
    setBusy(true);
    setError(false);
    try {
      const snapshot = await readSnapshot(client, frame, layout, guard.signal);
      if (guard.signal.aborted) return;
      if (!accept(snapshot)) throw new Error('Incompatible layout');
      onClose();
      router.push('/studio/ready');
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
    <Button label={selecting ? 'Dùng khung này' : 'Chọn bố cục để dùng khung'}
      disabled={!frame.images || (selecting && frame.layout_id !== layout)} loading={busy} onPress={pick} />
  </Modal>;
}

export function FrameLibrary() {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string; frame?: string }>();
  const selecting = params.mode === 'select';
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
    const timer = setTimeout(() => { setSearch(text); setPage(0); }, 250);
    return () => clearTimeout(timer);
  }, [text]);
  const categories = useQuery({
    queryKey: ['categories', auth.session?.user.id], enabled: Boolean(auth.client),
    queryFn: ({ signal }) => {
      if (!auth.client) throw new Error('Catalog client unavailable');
      return readCategories(auth.client, signal);
    },
  });
  const frames = useCatalog({ layout, category, search, page });
  const frameId = typeof params.frame === 'string' && /^[0-9a-f-]{36}$/i.test(params.frame) ? params.frame : undefined;
  const link = useCatalog({ id: frameId, layout, page: 0, size: 1 }, Boolean(frameId && !dismissed));
  const linked = frameId && !dismissed ? link.data?.rows[0] : undefined;
  const detail = open ?? linked;
  const rows = frames.data?.rows;
  useEffect(() => {
    if (rows) void prefetchFrameThumbnails(rows.flatMap((frame) => frame.images ? [frame.images.primary] : []));
  }, [rows]);
  if (selecting && !current) return <Redirect href="/studio/layout" />;

  function clear() { setText(''); setSearch(''); setCategory(undefined); setFilterLayout(undefined); setPage(0); }

  return <CatalogPage active="frames">
    <Heading>{selecting ? 'Chọn khung ảnh' : 'Khám phá khung ảnh'}</Heading>
    {selecting && current && <Button label={`Đổi bố cục · ${layouts[current].label}`}
      variant="secondary" onPress={() => router.push('/studio/layout')} />}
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
      <EmptyState title="Không tìm thấy khung" actionLabel={page ? 'Về trang đầu' : 'Xóa bộ lọc'} onAction={clear} />}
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
  if (!frame) return <Redirect href="/studio/layout" />;
  return <CatalogPage active="studio">
    <Heading>Đã chọn khung</Heading>
    <Text style={styles.copy}>{frame.name} · {layouts[frame.layout].label} · {frame.width} × {frame.height} px</Text>
    <Button label="Đổi khung" onPress={() => router.push({ pathname: '/studio/frames', params: { mode: 'select' } })} />
  </CatalogPage>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.canvas },
  scroll: { paddingVertical: spacing.lg },
  stack: { gap: spacing.lg },
  hero: { gap: spacing.lg },
  heroDesktop: { flexDirection: 'row', alignItems: 'center' },
  heroCopy: { flex: 1, gap: spacing.md, minWidth: 0 },
  heroImage: { width: '100%', aspectRatio: 1.6, borderRadius: radius.lg, backgroundColor: palette.linen },
  heroImageDesktop: { width: '52%' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: { flexBasis: '42%', flexGrow: 1, maxWidth: 460, minWidth: 0 },
  wideTile: { flexBasis: '21%', maxWidth: 360 },
  title: { ...type.headline, color: palette.ink },
  sectionTitle: { ...type.headlineSmall, color: palette.ink },
  copy: { ...type.body, color: palette.muted },
  warning: { ...type.bodySmall, color: palette.error },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  layoutSize: { ...type.labelSmall, color: palette.muted, alignSelf: 'center', paddingTop: spacing.xs },
  thumbnail: { width: '100%', height: '100%' },
  previewSurface: { height: 240, backgroundColor: palette.linen, borderRadius: radius.base },
  previewImage: { flex: 1 },
});
