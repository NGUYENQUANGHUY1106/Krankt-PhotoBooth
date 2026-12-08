import { useURL } from 'expo-linking';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { Button } from '../../components/actions';
import { authCallbackBase, parseAuthCallback } from '../../schemas/auth';
import { AuthLayout, AuthMessage } from './auth-layout';
import { useAuth } from './session';

export function AuthCallback() {
  const router = useRouter();
  const auth = useAuth();
  const nativeUrl = useURL();
  const started = useRef(false);
  const [failed, setFailed] = useState(false);
  const sdk = auth.client;

  useEffect(() => {
    if (!auth.ready || !sdk || started.current) return;
    if (Platform.OS !== 'web' && !nativeUrl) {
      const timer = setTimeout(() => setFailed(true), 1500);
      return () => clearTimeout(timer);
    }
    started.current = true;
    async function complete() {
      try {
        const web = Platform.OS === 'web';
        const base = authCallbackBase(web ? window.location.origin : undefined);
        const raw = web ? window.location.href : nativeUrl;
        const callback = raw && parseAuthCallback(raw, base);
        if (web) window.history.replaceState(window.history.state, '', '/auth/callback');
        if (!callback || !sdk) throw new Error('Invalid auth callback');
        const { data, error } = await sdk.auth.exchangeCodeForSession(callback.code, { flowId: callback.flowId });
        if (error || !data.session) throw new Error('Invalid auth code');
        const recovering = 'redirectType' in data && data.redirectType === 'recovery';
        if (recovering !== (callback.kind === 'recovery') || !data.user.email_confirmed_at) {
          await sdk.auth.signOut({ scope: 'local' });
          throw new Error('Invalid auth flow');
        }
        router.replace(recovering ? '/reset-password' : '/home');
      } catch {
        setFailed(true);
      }
    }
    void complete();
  }, [auth.ready, nativeUrl, router, sdk]);

  const error = failed || auth.unavailable;
  return <AuthLayout title={error ? 'Liên kết không hợp lệ' : 'Đang kiểm tra liên kết'} icon="mail">
    {error ? <>
      <AuthMessage error text="Liên kết có thể đã hết hạn, đã dùng hoặc được mở trên thiết bị khác." />
      <Button label="Về đăng nhập" onPress={() => router.replace('/login')} />
      <Button label="Yêu cầu đặt lại mật khẩu" variant="tertiary" onPress={() => router.replace('/forgot-password')} />
    </> : <AuthMessage text="Vui lòng chờ trong giây lát." />}
  </AuthLayout>;
}
