import { useRef, useState } from 'react';
import { Button } from '../../components/actions';
import { RequireAccount } from './account';
import { AuthLayout, AuthMessage } from './auth-layout';
import { useAuth } from './session';

export default function SessionDebug() {
  const { client, session } = useAuth();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');
  const pending = useRef(false);

  async function refresh() {
    if (pending.current || !client || !session) return;
    pending.current = true;
    setBusy(true);
    setResult('');
    try {
      const { data, error } = await client.auth.refreshSession();
      setResult(!error && data.session?.user.id === session.user.id
        ? 'Làm mới phiên thành công.' : 'Không làm mới được phiên.');
    } catch {
      setResult('Không làm mới được phiên.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <RequireAccount>
    <AuthLayout title="Kiểm thử phiên đăng nhập">
      <Button label="Làm mới phiên (kiểm thử)" loading={busy} onPress={refresh} />
      <AuthMessage text={result} />
    </AuthLayout>
  </RequireAccount>;
}
