import { Redirect } from 'expo-router';
import { Loading } from '../src/components/feedback';
import { useAuth } from '../src/features/auth/session';

export default function Index() {
  const { ready, recovery, session } = useAuth();
  if (!ready) return <Loading label="Đang kiểm tra phiên" />;
  return <Redirect href={recovery ? '/reset-password' : session ? '/home' : '/login'} />;
}
