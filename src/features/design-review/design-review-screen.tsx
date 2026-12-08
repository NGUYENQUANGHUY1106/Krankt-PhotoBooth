import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, IconButton } from '../../components/actions';
import { Card, FilterCard, LayoutCard, PhotoCard } from '../../components/cards';
import type { PhotoCount } from '../../components/cards';
import { EmptyState, ErrorState, Loading, Modal, Skeleton, Toast } from '../../components/feedback';
import { Input, PasswordInput } from '../../components/fields';
import { ResponsiveContainer, useLayout } from '../../components/layout';
import { Header, Sidebar } from '../../components/navigation';
import { palette, spacing, type } from '../../theme/tokens';

const photos = {
  original: require('../../../design/stitch/media/seoul-linen.jpg'),
  warm: require('../../../design/stitch/media/rose-diary.jpg'),
};
const layouts = [
  { count: 2, title: 'Dải 2 ảnh' },
  { count: 3, title: 'Dải 3 ảnh' },
  { count: 4, title: 'Dải 4 ảnh' },
  { count: 6, title: 'Lưới 6 ảnh' },
] as const;

const panels = [
  { id: 'fields', label: 'Biểu mẫu' },
  { id: 'studio', label: 'Bố cục studio' },
  { id: 'states', label: 'Trạng thái' },
] as const;

export default function DesignReviewScreen({ onClose }: { onClose: () => void }) {
  const { tablet, desktop } = useLayout();
  const [panel, setPanel] = useState<(typeof panels)[number]['id']>('fields');
  const [count, setCount] = useState<PhotoCount>(4);
  const [filter, setFilter] = useState<keyof typeof photos>('original');
  const [confirm, setConfirm] = useState(false);
  const [toast, setToast] = useState('');

  return (
    <SafeAreaView style={styles.screen}>
      <Header title="Duyệt giao diện B3.02" leading={<IconButton icon="arrow_back" label="Thoát bản duyệt UI" onPress={onClose} />} />
      <ScrollView keyboardShouldPersistTaps="handled">
        <ResponsiveContainer style={styles.content}>
          <View style={styles.row}>
            {panels.map((item) => (
              <Button key={item.id} label={item.label} onPress={() => setPanel(item.id)}
                variant={panel === item.id ? 'primary' : 'secondary'} />
            ))}
          </View>

          {panel === 'fields' && (
            <View style={[styles.main, tablet && styles.columns]}>
              <Card elevated style={[styles.column, tablet && styles.wideColumn]}>
                <Text accessibilityRole="header" style={[type.headlineSmall, styles.title]}>Chào mừng bạn trở lại</Text>
                <Input label="Email" placeholder="ban@example.com" keyboardType="email-address" autoCapitalize="none" />
                <PasswordInput label="Mật khẩu" placeholder="Nhập mật khẩu mẫu" />
                <Button label="Đăng nhập" disabled onPress={() => undefined} />
              </Card>
              <Card style={[styles.column, tablet && styles.wideColumn]}>
                <Text accessibilityRole="header" style={[type.title, styles.title]}>Tìm kiếm và kiểm tra dữ liệu</Text>
                <Input label="Tìm khung ảnh" variant="search" placeholder="Tên hoặc chủ đề" />
                <Input label="Email xác minh" error="Nhập địa chỉ email hợp lệ." defaultValue="email-mau" />
                <Input label="Email đã xác nhận" editable={false} defaultValue="ban@example.com" />
              </Card>
            </View>
          )}

          {panel === 'studio' && (
            <View style={[styles.main, desktop && styles.columns]}>
              <View style={[styles.column, desktop && styles.wideColumn]}>
                <Sidebar title="Chọn bố cục">
                  <View style={styles.row}>
                    {layouts.map((item) => (
                      <View key={item.count} style={styles.layoutTile}>
                        <LayoutCard {...item} selected={count === item.count} onPress={() => setCount(item.count)} />
                      </View>
                    ))}
                  </View>
                </Sidebar>
                <Sidebar title="Mẫu bộ lọc">
                  <View style={styles.row}>
                    <FilterCard label="Gốc" source={photos.original} selected={filter === 'original'} onPress={() => setFilter('original')} />
                    <FilterCard label="Film ấm" source={photos.warm} selected={filter === 'warm'} onPress={() => setFilter('warm')} />
                  </View>
                </Sidebar>
              </View>
              <View style={[styles.column, desktop && styles.wideColumn]}>
                <Text accessibilityRole="header" style={[type.headlineSmall, styles.title]}>Xem lại ảnh</Text>
                <PhotoCard source={photos[filter]} number={1} onRetake={() => setConfirm(true)} />
              </View>
            </View>
          )}

          {panel === 'states' && (
            <View style={[styles.main, tablet && styles.columns]}>
              <View style={[styles.column, tablet && styles.wideColumn]}>
                <Card><Skeleton height={100} /><Skeleton height={16} width="64%" /><Loading label="Đang tải khung ảnh" /></Card>
                <EmptyState title="Chưa có khung phù hợp" detail="Thử từ khoá khác hoặc xoá bộ lọc." />
              </View>
              <View style={[styles.column, tablet && styles.wideColumn]}>
                <ErrorState title="Camera đang được dùng" detail="Đóng ứng dụng khác đang dùng camera rồi thử lại."
                  actionLabel="Thử kết nối lại" onAction={() => setToast('Đã nhận yêu cầu thử lại trong bản duyệt UI.')}
                  icon="no_photography" />
                <Button label="Xem thông báo lưu ảnh" variant="secondary" onPress={() => setToast('Ảnh mẫu đã sẵn sàng.')} />
              </View>
            </View>
          )}

          {toast ? <Toast key={toast} message={toast} onDismiss={() => setToast('')} /> : null}
        </ResponsiveContainer>
      </ScrollView>
      <Modal visible={confirm} title="Chụp lại ảnh mẫu?" onClose={() => setConfirm(false)}>
        <Text style={[type.body, styles.title]}>Ảnh mẫu hiện tại sẽ được thay khi bạn xác nhận.</Text>
        <View style={styles.row}>
          <Button label="Giữ ảnh" variant="secondary" onPress={() => setConfirm(false)} />
          <Button label="Đổi ảnh mẫu" onPress={() => {
            setFilter(filter === 'original' ? 'warm' : 'original');
            setConfirm(false);
            setToast('Đã thay ảnh mẫu.');
          }} />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.canvas },
  content: { gap: spacing.lg, paddingVertical: spacing.lg },
  main: { gap: spacing.md },
  columns: { flexDirection: 'row', alignItems: 'flex-start' },
  column: { minWidth: 0, gap: spacing.md },
  wideColumn: { flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  layoutTile: { flexGrow: 1, flexBasis: 112 },
  title: { color: palette.ink },
});
