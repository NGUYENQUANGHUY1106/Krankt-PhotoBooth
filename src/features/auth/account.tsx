import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { Button } from '../../components/actions';
import { Card } from '../../components/cards';
import { PasswordInput } from '../../components/fields';
import { palette, spacing, type } from '../../theme/tokens';
import { CatalogPage } from '../catalog/catalog-page';
import { AuthLayout, AuthMessage } from './auth-layout';
import { useAuth } from './session';

export function AccountSettings() {
  const router = useRouter();
  const auth = useAuth();
  const [confirm, setConfirm] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const locked = useRef(false);

  async function finish(remove: boolean) {
    if (locked.current || !auth.client || !auth.session || (remove && (!confirm || !password))) return;
    locked.current = true;
    setBusy(true);
    setError('');
    try {
      if (remove) {
        const result = await auth.client.functions.invoke('delete-account', { body: { confirm: true, password } });
        if (result.error) throw result.error;
        setPassword('');
      }
      await auth.signOut();
      router.replace('/login');
    } catch {
      setError(remove ? 'Chưa thể xóa tài khoản. Kiểm tra mật khẩu hoặc thử lại sau.' : 'Chưa thể đăng xuất. Vui lòng thử lại.');
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  return <CatalogPage>
    <Text accessibilityRole="header" aria-level={1} style={styles.title}>Cài đặt tài khoản</Text>
    <Card style={styles.settings}>
      <Text style={styles.copy}>Camera chỉ được dùng khi bạn cho phép. Ảnh phiên chụp được xử lý trên thiết bị, và ảnh bạn đã lưu vẫn thuộc thư viện của bạn.</Text>
      <Button label="Đăng xuất" variant="secondary" disabled={busy} onPress={() => finish(false)} />
      {!confirm ? <Button label="Xóa tài khoản" variant="tertiary" disabled={busy} onPress={() => setConfirm(true)} /> : <>
        <AuthMessage text="Thao tác này xóa tài khoản và hồ sơ gắn với tài khoản. Bạn cần nhập mật khẩu để xác nhận." />
        <PasswordInput label="Mật khẩu hiện tại" value={password} onChangeText={setPassword} editable={!busy} />
        <Button label="Xác nhận xóa tài khoản" onPress={() => finish(true)} disabled={!password} loading={busy} />
        <Button label="Hủy" variant="secondary" disabled={busy} onPress={() => { setPassword(''); setConfirm(false); setError(''); }} />
      </>}
      <AuthMessage text={error} error />
    </Card>
  </CatalogPage>;
}

const styles = StyleSheet.create({
  title: { ...type.headline, color: palette.ink },
  copy: { ...type.body, color: palette.muted },
  settings: { gap: spacing.md, width: '100%', maxWidth: 540 },
});

export function RequireAccount({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  if (!auth.ready) return <AuthLayout title="Đang kiểm tra phiên" />;
  if (auth.recovery) return <Redirect href="/reset-password" />;
  if (!auth.session) return <Redirect href="/login" />;
  return children;
}

export function Forbidden() {
  const router = useRouter();
  return <AuthLayout title="Bạn không có quyền truy cập" icon="lock">
    <Button label="Về trang đầu" onPress={() => router.replace('/')} />
  </AuthLayout>;
}

export function AdminAccess() {
  const auth = useAuth();
  const [allowed, setAllowed] = useState<boolean>();
  const { client, session } = auth;
  useFocusEffect(useCallback(() => {
    let current = true;
    setAllowed(undefined);
    if (Platform.OS !== 'web') setAllowed(false);
    else if (client && session) {
      void client.rpc('current_user_is_admin').then(({ data, error }) => {
        if (current) setAllowed(!error && data === true);
      }, () => { if (current) setAllowed(false); });
    }
    return () => { current = false; };
  }, [client, session]));
  return <RequireAccount>{allowed === false ? <Redirect href="/forbidden" /> :
    <AuthLayout title={allowed ? 'Quản trị' : 'Đang kiểm tra quyền'} />}</RequireAccount>;
}
