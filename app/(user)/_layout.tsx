import { Slot } from 'expo-router';
import { RequireAccount } from '../../src/features/auth/account';
import { useAuth } from '../../src/features/auth/session';
import { CatalogProvider } from '../../src/features/catalog/catalog-provider';

export default function UserLayout() {
  const { session } = useAuth();
  return <RequireAccount>
    <CatalogProvider key={session?.user.id}><Slot /></CatalogProvider>
  </RequireAccount>;
}
