import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/actions';
import { Card, FrameCard, LayoutPreview } from '../../components/cards';
import { Modal } from '../../components/feedback';
import { Icon } from '../../components/icon';
import { ResponsiveContainer, useLayout } from '../../components/layout';
import { Footer, Header, MobileNavigation } from '../../components/navigation';
import type { NavigationItem } from '../../components/navigation';
import { palette, radius, spacing, type } from '../../theme/tokens';
import { useReducedMotion } from '../../theme/use-reduced-motion';

const desktopHero = require('../../../design/stitch/media/hero-desktop.jpg');
const mobileHero = require('../../../design/stitch/media/hero-mobile.jpg');

const frames = [
  { title: 'Seoul Linen', detail: 'Hàn Quốc · Dải 4 ảnh', count: 4 },
  { title: 'Rose Diary', detail: 'Vintage · Dải 4 ảnh', count: 4 },
  { title: 'Winter Chamomile', detail: 'Lễ hội · Lưới 6 ảnh', count: 6 },
] as const;

const steps = [
  { icon: 'filter_frames', title: 'Chọn khung và bố cục', detail: 'Ghép 2, 3, 4 hoặc 6 ảnh theo kiểu bạn thích.' },
  { icon: 'photo_camera', title: 'Chụp ảnh', detail: 'Bật camera và chọn thời gian đếm ngược.' },
  { icon: 'photo_library', title: 'Lưu ảnh về máy', detail: 'Xem lại, chỉnh màu và tải ảnh PNG hoặc JPG.' },
] as const;

type Section = 'intro' | 'frames' | 'guide';

export default function LandingScreen({ onPrototype, onReview, onAccount, accountLabel }: {
  onPrototype?: () => void; onReview?: () => void; onAccount: () => void; accountLabel: string;
}) {
  const { tablet, desktop } = useLayout();
  const reduced = useReducedMotion();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const offsets = useRef<Record<Section, number>>({ intro: 0, frames: 0, guide: 0 });
  const [active, setActive] = useState<Section>('intro');
  const [frame, setFrame] = useState<(typeof frames)[number]>();

  function openSection(section: Section) {
    setActive(section);
    scroll.current?.scrollTo({ y: offsets.current[section], animated: !reduced });
  }

  const items: NavigationItem[] = [
    { label: 'Trang đầu', icon: 'home', active: active === 'intro', onPress: () => openSection('intro') },
    { label: 'Khung ảnh', icon: 'filter_frames', active: active === 'frames', onPress: () => openSection('frames') },
    { label: 'Cách chụp', icon: 'info', active: active === 'guide', onPress: () => openSection('guide') },
  ];

  return (
    <SafeAreaView style={styles.page}>
      <Header items={tablet ? items : undefined} />
      <ScrollView ref={scroll} contentContainerStyle={styles.scroll}>
        <ResponsiveContainer style={[styles.hero, desktop && styles.desktopHero]}>
          <View style={styles.heroCopy}>
            <Text accessibilityRole="header" aria-level={1} style={[desktop ? type.display : type.displaySmall, styles.title]}>
              Mỗi khoảnh khắc nhỏ đều đáng giữ lại.
            </Text>
            <Text style={[type.body, styles.muted]}>Chụp ảnh cùng bạn bè, chọn khung yêu thích và lưu lại một dải ảnh mang dấu ấn của bạn.</Text>
            <View style={styles.actions}>
              <Button label="Khám phá khung" icon="filter_frames" onPress={() => openSection('frames')} />
              <Button label="Xem cách chụp" variant="secondary" onPress={() => openSection('guide')} />
              <Button label={accountLabel} variant="tertiary" onPress={onAccount} />
            </View>
          </View>
          <Image
            source={desktop ? desktopHero : mobileHero}
            contentFit="cover"
            accessibilityLabel="Những dải ảnh photobooth in trên bàn gỗ"
            style={[styles.heroImage, desktop && styles.desktopImage]}
          />
        </ResponsiveContainer>

        <ResponsiveContainer
          onLayout={({ nativeEvent }) => { offsets.current.frames = nativeEvent.layout.y - spacing.md; }}
          style={styles.section}
        >
          <Text accessibilityRole="header" aria-level={2} style={[tablet ? type.headline : type.headlineSmall, styles.title]}>Khung ảnh mẫu</Text>
          <View style={styles.grid}>
            {frames.map((item) => (
              <View key={item.title} style={[styles.tile, { flexBasis: tablet ? 220 : 140, maxWidth: tablet ? 400 : 360 }]}>
                <FrameCard title={item.title} detail={item.detail} preview={<LayoutPreview count={item.count} />}
                  onPress={() => setFrame(item)} />
              </View>
            ))}
          </View>
        </ResponsiveContainer>

        <ResponsiveContainer
          onLayout={({ nativeEvent }) => { offsets.current.guide = nativeEvent.layout.y - spacing.md; }}
          style={styles.section}
        >
          <Text accessibilityRole="header" aria-level={2} style={[tablet ? type.headline : type.headlineSmall, styles.title]}>Cách chụp photobooth</Text>
          <View style={[styles.steps, tablet && styles.stepsWide]}>
            {steps.map((step) => (
              <Card key={step.title} style={[styles.step, tablet && styles.stepWide]}>
                <View style={styles.stepIcon}><Icon name={step.icon} size={22} color={palette.forest} /></View>
                <Text style={[type.titleSmall, styles.title]}>{step.title}</Text>
                <Text style={[type.bodySmall, styles.muted]}>{step.detail}</Text>
              </Card>
            ))}
          </View>
        </ResponsiveContainer>

        <Footer>
          {__DEV__ && onPrototype && onReview && (
            <View style={styles.actions}>
              <Button label="Mở prototype B3.01" variant="secondary" onPress={onPrototype} />
              <Button label="Xem UI B3.02" variant="secondary" onPress={onReview} />
            </View>
          )}
        </Footer>
      </ScrollView>
      {!tablet && <MobileNavigation items={items} />}
      {frame && (
        <Modal visible title={frame.title} onClose={() => setFrame(undefined)}>
          <View style={styles.frameDetail}><LayoutPreview count={frame.count} /></View>
          <Text style={[type.bodySmall, styles.muted]}>{frame.detail}</Text>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.canvas },
  scroll: { paddingTop: spacing.lg, gap: spacing.section },
  hero: { gap: spacing.lg },
  desktopHero: { flexDirection: 'row', alignItems: 'center', gap: spacing.section, paddingVertical: spacing.md },
  heroCopy: { flexShrink: 1, minWidth: 0, gap: spacing.md },
  heroImage: { width: '100%', aspectRatio: 1.6, borderRadius: radius.lg, backgroundColor: palette.linen },
  desktopImage: { width: '54%', aspectRatio: 1.45 },
  title: { color: palette.ink },
  muted: { color: palette.muted },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  section: { gap: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: { flexGrow: 1, minWidth: 0 },
  steps: { gap: spacing.md },
  stepsWide: { flexDirection: 'row' },
  step: { backgroundColor: palette.cream },
  stepWide: { flex: 1 },
  stepIcon: { alignSelf: 'flex-start', padding: spacing.sm, backgroundColor: palette.linen, borderRadius: radius.pill },
  frameDetail: { width: '100%', aspectRatio: 1.33, borderRadius: radius.base,
    alignItems: 'center', justifyContent: 'center', backgroundColor: palette.linen },
});
