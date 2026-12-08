import { Image } from 'expo-image';
import { useState } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';
import { resolveFrameImages } from '../../lib/frame-images';
import { colors } from '../../theme/colors';

// Version and content hashes from the public CC0 fixtures used by the B3.03.EXT import tests.
const frame = '10000000-0000-4000-8000-000000000001';
const version = '20000000-0000-4000-8000-000000000001';
const fixtureImages = [
  { kind: 'thumbnail', prefix: 'thumbnails', sha256: '8c3782c48c2014517412a391bd7c5fab21246f007ef0ea5b31c0c3fc3000b8ff' },
  { kind: 'overlay', prefix: 'frames', sha256: 'a30d4dc9eb3f1ad8c41cc4b6da3c5e29491d04b05b83f2302462b46472fa1383' },
].map(({ prefix, kind, sha256 }) => ({
  kind,
  frame_version_id: version,
  content_type: 'image/png',
  object_key: `${prefix}/${frame}/${version}/${sha256}.png`,
  sha256,
}));

export function R2FixtureCheck() {
  const [open, setOpen] = useState(false);
  const fixture = resolveFrameImages({ id: version, frame_id: frame, thumbnail_path: null, overlay_path: null }, fixtureImages, {});
  const assets = fixture?.primary;
  if (!assets?.overlay) return null;

  return (
    <View style={styles.panel}>
      <Button title={open ? 'Đóng kiểm tra R2' : 'Mở kiểm tra R2'} onPress={() => setOpen(!open)} />
      {open && (
        <View style={styles.samples}>
          <FixturePreview title="Thumbnail R2" source={assets.thumbnail} />
          <FixturePreview title="Overlay R2" source={assets.overlay} />
        </View>
      )}
    </View>
  );
}

function FixturePreview({ title, source }: { title: string; source: { uri: string; cacheKey: string } }) {
  const [status, setStatus] = useState('Đang tải…');

  return (
    <View style={styles.sample}>
      <Text style={styles.status}>{title}</Text>
      <View style={styles.background}>
        <View style={styles.left} />
        <View style={styles.right} />
        <Image
          accessibilityLabel={title}
          style={StyleSheet.absoluteFill}
          source={source}
          cachePolicy="memory-disk"
          contentFit="contain"
          onLoad={({ source, cacheType }) => setStatus(`${source.width} × ${source.height} px · cache: ${cacheType}`)}
          onError={() => setStatus('Không tải được ảnh R2.')}
        />
      </View>
      <Text accessibilityLiveRegion="polite" style={styles.status}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 12 },
  samples: { flexDirection: 'row', gap: 12 },
  sample: { flex: 1, gap: 6 },
  background: { height: 150, flexDirection: 'row' },
  left: { flex: 1, backgroundColor: '#D3E5D9' },
  right: { flex: 1, backgroundColor: '#EBD3DF' },
  status: { color: colors.text, fontSize: 14 },
});
