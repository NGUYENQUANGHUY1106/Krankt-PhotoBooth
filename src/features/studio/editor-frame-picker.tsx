import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '../../components/actions';
import { FrameCard } from '../../components/cards';
import { ErrorState, Loading, Modal } from '../../components/feedback';
import type { SlotPhoto } from '../../stores/studio-session';
import { palette, spacing, type } from '../../theme/tokens';
import { useAuth } from '../auth/session';
import { readFrames, readSnapshot } from '../catalog/catalog-data';
import type { CatalogFrame, LayoutId, FrameSnapshot } from '../catalog/catalog-data';
import { useStudio } from '../catalog/catalog-provider';

export function EditorFramePicker({ layout, captures, close, onPick }: {
  layout: LayoutId; captures: readonly SlotPhoto[]; close: () => void;
  onPick?: (snapshot?: FrameSnapshot) => void;
}) {
  const { client, session } = useAuth();
  const select = useStudio((state) => state.selectEditorFrame);
  const frameVersionId = useStudio((state) => state.frame?.frameVersionId);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const operation = useRef<AbortController | null>(null);
  useEffect(() => () => operation.current?.abort(), []);
  const frames = useQuery({
    queryKey: ['editor-frames', session?.user.id, layout, page],
    enabled: Boolean(client),
    queryFn: ({ signal }) => {
      if (!client) throw new Error('Catalog client unavailable');
      return readFrames(client, { layout, page }, signal);
    },
  });
  const available = frames.data?.rows.flatMap((frame) => frame.images ? [{ frame, source: frame.images.primary.thumbnail }] : []);

  async function pick(frame: CatalogFrame) {
    if (!client || !frame.images) return;
    operation.current?.abort();
    const request = new AbortController();
    operation.current = request;
    setLoading(true);
    setError(false);
    try {
      const snapshot = await readSnapshot(client, frame, layout, request.signal);
      if (request.signal.aborted) return;
      if (onPick) onPick(snapshot);
      else if (!select(captures, snapshot)) throw new Error('Studio session changed');
      close();
    } catch {
      if (!request.signal.aborted) setError(true);
    } finally {
      if (!request.signal.aborted) {
        operation.current = null;
        setLoading(false);
      }
    }
  }

  return <Modal visible title="Đổi khung ảnh" onClose={close}>
    <Button label="Không dùng khung" variant="secondary" onPress={() => {
      operation.current?.abort();
      if (onPick) { onPick(); close(); }
      else if (select(captures)) close();
    }} />
    {loading && <Loading label="Đang tải khung" />}
    {error && <Text accessibilityRole="alert" style={styles.error}>Chưa tải được khung này. Khung hiện tại vẫn được giữ.</Text>}
    {frames.isPending && <Loading label="Đang tải khung tương thích" />}
    {frames.isError && <ErrorState title="Chưa tải được thư viện" actionLabel="Thử lại" onAction={() => void frames.refetch()} />}
    {frames.data && <ScrollView style={styles.list} contentContainerStyle={styles.stack}>
      {available?.map(({ frame, source }) => <FrameCard key={frame.version.id}
        title={frame.name} detail={frame.category.name} selected={frame.version.id === frameVersionId}
        source={source} onPress={() => void pick(frame)} />)}
      {available?.length === 0 && <Text style={styles.copy}>Không có khung phù hợp.</Text>}
    </ScrollView>}
    <View style={styles.actions}>
      {page > 0 && <Button label="Trang trước" variant="tertiary" onPress={() => setPage(page - 1)} />}
      {frames.data?.hasMore && <Button label="Trang sau" variant="tertiary" onPress={() => setPage(page + 1)} />}
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  list: { maxHeight: 250 },
  stack: { gap: spacing.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  copy: { ...type.bodySmall, color: palette.muted },
  error: { ...type.bodySmall, color: palette.error },
});
