import { useRouter } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { Button } from '../../components/actions';
import { Card } from '../../components/cards';
import { Icon } from '../../components/icon';
import { palette, spacing, type } from '../../theme/tokens';
import { CatalogPage } from './catalog-page';

export function PhotoGuide() {
  const router = useRouter();
  return <CatalogPage>
    <Text accessibilityRole="header" aria-level={1} style={styles.title}>Cách chụp Photobooth</Text>
    <Card style={styles.step}>
      <Icon name="grid_view" color={palette.forest} />
      <Text style={styles.heading}>Chọn bố cục</Text>
      <Text style={styles.copy}>Chọn bố cục 2, 3, 4 hoặc 6 ảnh để bắt đầu.</Text>
    </Card>
    <Card style={styles.step}>
      <Icon name="filter_frames" color={palette.forest} />
      <Text style={styles.heading}>Chọn khung ảnh</Text>
      <Text style={styles.copy}>Mở bản xem trước rồi chọn khung phù hợp, hoặc chụp không khung.</Text>
    </Card>
    <Card style={styles.step}>
      <Icon name="photo_camera" color={palette.forest} />
      <Text style={styles.heading}>Chuẩn bị chụp</Text>
      <Text style={styles.copy}>Bật camera, cấp quyền và chọn hẹn giờ. Khi bắt đầu, máy tự chụp đủ số ảnh theo bố cục.</Text>
    </Card>
    <Button label="Chọn bố cục" icon="grid_view" onPress={() => router.push('/studio/layout')} />
  </CatalogPage>;
}

const styles = StyleSheet.create({
  title: { ...type.headline, color: palette.ink },
  heading: { ...type.titleSmall, color: palette.ink },
  copy: { ...type.body, color: palette.muted },
  step: { gap: spacing.sm },
});
