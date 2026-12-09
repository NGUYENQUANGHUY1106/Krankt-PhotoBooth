import { Image } from 'expo-image';
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/actions';
import { Card, PhotoCard } from '../../components/cards';
import { Modal } from '../../components/feedback';
import { ResponsiveContainer, useLayout } from '../../components/layout';
import { hasCompletePhotos } from '../../stores/studio-session';
import type { SlotPhoto } from '../../stores/studio-session';
import { palette, radius, spacing, type } from '../../theme/tokens';
import { layouts } from '../catalog/catalog-data';
import type { FrameSnapshot, LayoutId } from '../catalog/catalog-data';
import { useStudio } from '../catalog/catalog-provider';
import { StudioFrameOverlay } from './studio-frame-overlay';

function ReviewComposition({ layout, frame, photos }: {
  layout: LayoutId; frame?: FrameSnapshot; photos: readonly (SlotPhoto | undefined)[];
}) {
  const { count, width, height } = layouts[layout];
  const columns = count === 6 ? 2 : 1;
  const rows = count / columns;
  const slots = frame?.slots ?? Array.from({ length: count }, (_, slot_index) => ({
    slot_index, x: 0.05 + (slot_index % columns) * 0.46, y: 0.04 + Math.floor(slot_index / columns) * 0.92 / rows,
    w: columns === 2 ? 0.44 : 0.9, h: 0.92 / rows - 0.02,
  }));
  return <Card style={styles.compositionCard}>
    <Text accessibilityRole="header" style={styles.subtitle}>Xem trước bố cục</Text>
    <View testID="review-composition" style={[styles.composition, {
      width: Math.min(200, 420 * width / height), aspectRatio: width / height,
      backgroundColor: frame?.backgroundColor ?? palette.paper,
    }]}>
      {slots.map(({ slot_index: index, x, y, w, h }) => {
        const photo = photos[index];
        return <View key={index} style={[styles.compositionSlot, {
          left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%`,
        }]}>
          {photo ? <Image source={{ uri: photo.uri }} contentFit="cover" style={StyleSheet.absoluteFill}
            accessible={false} cachePolicy="none" enforceEarlyResizing /> : <Text style={styles.copy}>{index + 1}</Text>}
        </View>;
      })}
      {frame && <StudioFrameOverlay key={frame.frameVersionId} frame={frame} />}
    </View>
    <Text style={styles.copy}>{frame?.name ?? 'Không khung'} · {layouts[layout].label}</Text>
  </Card>;
}

export function PhotoReview() {
  const router = useRouter();
  const { desktop } = useLayout();
  const { layout, frame, captures, prepareRetake, confirmReview, restart } = useStudio((state) => state);
  const [decoded, setDecoded] = useState<Partial<Record<string, 'ok' | 'error'>>>({});
  const [view, setView] = useState<number>();
  const [reset, setReset] = useState(false);
  if (!layout) return <Redirect href="/studio/layout" />;
  const { count } = layouts[layout];
  const photos = Array.from({ length: count }, (_, slot) => captures.find((photo) => photo.slotIndex === slot));
  const usable = photos.map((photo) => photo && decoded[photo.uri] === 'ok' ? photo : undefined);
  const complete = usable.every(Boolean) && hasCompletePhotos(layout, captures);
  const viewed = view === undefined ? undefined : usable[view];

  function updateDecode(uri: string, status: 'ok' | 'error') {
    setDecoded((prev) => prev[uri] === status ? prev : { ...prev, [uri]: status });
  }

  return <SafeAreaView style={styles.screen}>
    <ScrollView contentContainerStyle={styles.scroll}>
      <ResponsiveContainer style={styles.stack}>
        <Button label="Về trang chủ" icon="arrow_back" variant="tertiary" onPress={() => router.replace('/home')} />
        <Text accessibilityRole="header" aria-level={1} style={[desktop ? type.display : type.displaySmall, styles.ink]}>
          Ảnh đã sẵn sàng để xem lại
        </Text>
        <Text accessibilityLiveRegion="polite" style={styles.copy}>
          {photos.every(Boolean) ? `Đã chụp đủ ${count}/${count} ảnh` : `Đã chụp ${photos.filter(Boolean).length}/${count} ảnh`}
        </Text>
        <View style={[styles.columns, desktop && styles.desktop]}>
          <View style={styles.grid}>
            {photos.map((photo, slot) => {
              const issue = !photo ? `Chưa có ảnh ${slot + 1}` : decoded[photo.uri] === 'error' ? 'Không mở được ảnh này' : undefined;
              return <View key={slot} style={styles.tile}>
                <PhotoCard key={photo?.uri} source={photo && { uri: photo.uri }} number={slot + 1} issue={issue}
                  onLoad={photo ? () => updateDecode(photo.uri, 'ok') : undefined}
                  onError={photo ? () => updateDecode(photo.uri, 'error') : undefined}
                  onView={usable[slot] ? () => setView(slot) : undefined}
                  onRetake={() => {
                    if (prepareRetake(slot)) router.push({ pathname: '/studio/camera', params: { retake: '1' } });
                  }} />
              </View>;
            })}
          </View>
          <View style={desktop ? styles.desktopPreview : undefined}>
            <ReviewComposition layout={layout} frame={frame} photos={usable} />
          </View>
        </View>
        {!complete && <Text style={styles.copy}>Mỗi ô cần có ảnh mở được để tiếp tục.</Text>}
        <View style={styles.actions}>
          <Button label="Chụp lại tất cả" variant="secondary" onPress={() => setReset(true)} />
          <Button label="Xác nhận ảnh" disabled={!complete} onPress={() => {
            if (confirmReview(captures)) router.push('/studio/editor');
          }} />
        </View>
        <Button label="Đổi bố cục" variant="tertiary" onPress={() => router.push('/studio/layout')} />
      </ResponsiveContainer>
    </ScrollView>
    {viewed && <Modal visible title={`Ảnh ${viewed.slotIndex + 1}`} onClose={() => setView(undefined)}>
      <Image source={{ uri: viewed.uri }} contentFit="contain" style={styles.largePhoto} cachePolicy="none" />
    </Modal>}
    {reset && <Modal visible title="Chụp lại tất cả?" onClose={() => setReset(false)}>
      <Text style={styles.copy}>Các ảnh tạm của phiên này sẽ được xóa.</Text>
      <Button label="Chụp lại tất cả ảnh" onPress={() => {
        setReset(false);
        restart();
        router.replace('/studio/camera');
      }} />
      <Button label="Giữ ảnh hiện tại" variant="secondary" onPress={() => setReset(false)} />
    </Modal>}
  </SafeAreaView>;
}

export function EditorHandoff() {
  const router = useRouter();
  const { layout, captures, confirmedPhotos, retakeSlot } = useStudio((state) => state);
  if (!layout || retakeSlot !== undefined || captures !== confirmedPhotos ||
    !hasCompletePhotos(layout, captures)) return <Redirect href="/studio/review" />;
  return <SafeAreaView style={styles.screen}>
    <ResponsiveContainer style={styles.scroll}>
      <Card>
        <Text accessibilityRole="header" aria-level={1} style={styles.subtitle}>Đã xác nhận ảnh</Text>
        <Text style={styles.copy}>Đã giữ đủ {captures.length} ảnh trong phiên. Tính năng chỉnh sửa đang được chuẩn bị.</Text>
        <Button label="Về xem lại ảnh" variant="secondary" onPress={() => router.dismissTo('/studio/review')} />
      </Card>
    </ResponsiveContainer>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.canvas },
  scroll: { paddingVertical: spacing.lg },
  stack: { gap: spacing.md },
  columns: { gap: spacing.md },
  desktop: { flexDirection: 'row', alignItems: 'flex-start' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', flex: 1, minWidth: 0, gap: spacing.sm },
  tile: { flexBasis: '48%', minWidth: 0 },
  desktopPreview: { width: 300 },
  compositionCard: { alignItems: 'center' },
  composition: { position: 'relative', maxWidth: '100%', overflow: 'hidden',
    borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm },
  compositionSlot: { position: 'absolute', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: palette.linen },
  largePhoto: { width: '100%', height: 300 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  ink: { color: palette.ink },
  subtitle: { ...type.titleSmall, color: palette.ink },
  copy: { ...type.bodySmall, color: palette.muted },
});
