import { Redirect, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';
import { Button } from '../../components/actions';
import { Input, PasswordInput } from '../../components/fields';
import { authCallbackBase, emailSchema, passwordSchema } from '../../schemas/auth';
import { palette, radius, spacing, type } from '../../theme/tokens';
import { AuthLayout, AuthMessage } from './auth-layout';
import { useAuth } from './session';

type Mode = 'login' | 'register' | 'verify' | 'forgot' | 'reset';
let pendingEmail = '';
let nextEmailAt = 0;
const localSignup = __DEV__ && process.env.EXPO_PUBLIC_LOCAL_SIGNUP_WITHOUT_CONFIRMATION === '1';

const titles = {
  login: 'Chào mừng trở lại',
  register: 'Tạo tài khoản',
  verify: 'Kiểm tra hộp thư',
  forgot: 'Quên mật khẩu?',
  reset: 'Đặt mật khẩu mới',
};
const actions = { login: 'Đăng nhập', register: 'Tạo tài khoản', verify: 'Gửi lại email xác minh',
  forgot: 'Gửi liên kết đặt lại', reset: 'Đặt lại mật khẩu' };
const instructions = {
  login: 'Đăng nhập để sử dụng studio photobooth.',
  register: 'Tạo tài khoản bằng email để sử dụng studio.',
  verify: 'Nếu địa chỉ đủ điều kiện, bạn sẽ nhận được email xác minh. Hãy mở liên kết trên thiết bị và trình duyệt đã gửi yêu cầu.',
  forgot: 'Nhập email bạn dùng để đăng nhập.',
  reset: 'Dùng ít nhất 8 ký tự và tối đa 72 byte UTF-8.',
};

function checkDeliveryError(error: { status?: number } | null) {
  if (error && (!error.status || error.status >= 500)) throw error;
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const auth = useAuth();
  const [email, setEmail] = useState(mode === 'verify' ? pendingEmail : '');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [seconds, setSeconds] = useState(0);
  const locked = useRef(false);
  const sendsEmail = (mode === 'register' && !localSignup) || mode === 'verify' || mode === 'forgot';

  useEffect(() => {
    if (!sendsEmail) return;
    const tick = () => setSeconds(Math.max(0, Math.ceil((nextEmailAt - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [sendsEmail]);

  if (auth.ready && mode !== 'reset' && auth.session && !auth.recovery) return <Redirect href="/home" />;
  if (auth.ready && mode !== 'reset' && auth.recovery) return <Redirect href="/reset-password" />;
  if (mode === 'verify' && localSignup) return <Redirect href="/login" />;
  if (auth.ready && mode === 'reset' && (!auth.session || !auth.recovery)) {
    return <AuthLayout title="Liên kết đặt lại không hợp lệ" icon="lock">
      <Button label="Yêu cầu liên kết mới" onPress={() => router.replace('/forgot-password')} />
    </AuthLayout>;
  }

  async function submit() {
    const sdk = auth.client;
    if (!sdk || locked.current || (sendsEmail && Date.now() < nextEmailAt)) return;
    const address = emailSchema.safeParse(email);
    if (mode !== 'reset' && !address.success) { setError('Nhập địa chỉ email hợp lệ.'); return; }
    if (mode === 'login' && !password) { setError('Nhập mật khẩu.'); return; }
    if (mode === 'register' || mode === 'reset') {
      if (!passwordSchema.safeParse(password).success) { setError(instructions.reset); return; }
      if (password !== confirmation) { setError('Hai mật khẩu chưa khớp.'); return; }
      if (mode === 'register' && !consent) { setError('Xác nhận bạn đã đọc thông báo quyền riêng tư.'); return; }
    }

    locked.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const value = address.data ?? '';
      if (mode === 'register' && localSignup) {
        const result = await sdk.auth.signUp({ email: value, password });
        if (result.error || !result.data.session) {
          setError('Không thể tạo tài khoản. Kiểm tra thông tin hoặc thử đăng nhập.');
        }
      } else if (sendsEmail) {
        const base = authCallbackBase(Platform.OS === 'web' ? window.location.origin : undefined);
        const emailRedirectTo = base + '?flow=' + (mode === 'forgot' ? 'recovery' : 'verify');
        nextEmailAt = Date.now() + 60_000;
        setSeconds(60);
        if (mode === 'register') {
          const result = await sdk.auth.signUp({ email: value, password, options: { emailRedirectTo } });
          if (result.data.session) {
            await auth.signOut();
            setError('Máy chủ chưa bật xác minh email.');
            return;
          }
          checkDeliveryError(result.error);
          pendingEmail = value;
          router.replace('/verify-email');
        } else {
          const result = mode === 'verify'
            ? await sdk.auth.resend({ email: value, type: 'signup', options: { emailRedirectTo } })
            : await sdk.auth.resetPasswordForEmail(value, { redirectTo: emailRedirectTo });
          checkDeliveryError(result.error);
          setNotice('Nếu địa chỉ đủ điều kiện, email sẽ được gửi. Kiểm tra cả thư rác.');
        }
      } else if (mode === 'login') {
        const result = await sdk.auth.signInWithPassword({ email: value, password });
        if (result.error?.code === 'email_not_confirmed' || (!result.error && !result.data.user?.email_confirmed_at)) {
          if (!result.error) await auth.signOut();
          if (localSignup) {
            setError('Tài khoản cũ này chưa xác nhận email. Hãy tạo tài khoản Local bằng địa chỉ khác.');
          } else {
            pendingEmail = value;
            router.replace('/verify-email');
          }
        } else if (result.error) setError('Không thể đăng nhập. Kiểm tra email và mật khẩu rồi thử lại.');
      } else {
        const result = await sdk.auth.updateUser({ password });
        if (result.error) throw result.error;
        const loggedOut = await sdk.auth.signOut({ scope: 'global' });
        if (loggedOut.error) throw loggedOut.error;
        await auth.signOut();
        router.replace('/login');
      }
    } catch {
      setError('Không thể hoàn tất yêu cầu. Kiểm tra kết nối và thử lại.');
    } finally {
      setBusy(false);
      locked.current = false;
    }
  }

  const disabled = busy || !auth.ready || auth.unavailable;
  return <AuthLayout title={titles[mode]} subtitle={instructions[mode]}
    icon={mode === 'verify' ? 'mail' : mode === 'forgot' || mode === 'reset' ? 'lock' : 'photo_camera'}
    onBack={mode === 'reset' || mode === 'login' ? undefined : () => router.replace('/login')}>
    {mode !== 'reset' && <Input label="Email" value={email} onChangeText={setEmail} editable={!disabled}
      keyboardType="email-address" autoCapitalize="none" autoComplete="email" autoCorrect={false} />}
    {(mode === 'login' || mode === 'register' || mode === 'reset') &&
      <PasswordInput label={mode === 'reset' ? 'Mật khẩu mới' : 'Mật khẩu'} value={password}
        onChangeText={setPassword} editable={!disabled} autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        onSubmitEditing={mode === 'login' ? submit : undefined} />}
    {(mode === 'register' || mode === 'reset') && <PasswordInput label="Xác nhận mật khẩu" value={confirmation}
      onChangeText={setConfirmation} editable={!disabled} autoComplete="new-password" onSubmitEditing={submit} />}
    {mode === 'register' && <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: consent }}
      disabled={disabled} onPress={() => setConsent(!consent)} style={styles.consent}>
      <Text aria-hidden style={styles.check}>{consent ? '✓' : ''}</Text>
      <Text style={styles.copy}>Tôi đã đọc và đồng ý. Camera chỉ hoạt động khi tôi cấp quyền. Ảnh phiên chụp được xử lý trên thiết bị. Email dùng để xác thực tài khoản.</Text>
    </Pressable>}
    {mode === 'login' && <Button label="Quên mật khẩu?" variant="tertiary" onPress={() => router.push('/forgot-password')} />}
    <AuthMessage text={auth.unavailable ? 'Không thể mở dịch vụ xác thực. Kiểm tra cấu hình ứng dụng rồi tải lại.' : error} error />
    <AuthMessage text={notice} />
    <Button label={seconds && sendsEmail ? `${actions[mode]} (${seconds}s)` : actions[mode]}
      onPress={submit} disabled={disabled || Boolean(seconds && sendsEmail)} loading={busy} />
    {mode === 'login' && <Button label="Tạo tài khoản" variant="secondary" onPress={() => router.push('/register')} />}
    {mode !== 'login' && <Button label="Về đăng nhập" variant="tertiary" onPress={async () => {
      if (mode === 'reset') {
        try { await auth.signOut(); } catch { setError('Chưa thể đăng xuất. Vui lòng thử lại.'); return; }
      }
      router.replace('/login');
    }} />}
  </AuthLayout>;
}

const styles = StyleSheet.create({
  consent: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', minHeight: 44 },
  check: { width: 22, height: 22, borderWidth: 1, borderColor: palette.primary, borderRadius: radius.sm, textAlign: 'center', color: palette.primary },
  copy: { ...type.bodySmall, color: palette.ink, flex: 1 },
});
