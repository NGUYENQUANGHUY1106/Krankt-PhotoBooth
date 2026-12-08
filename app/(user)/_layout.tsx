import { Slot } from 'expo-router';
import { RequireAccount } from '../../src/features/auth/account';

export default function UserLayout() {
  return <RequireAccount><Slot /></RequireAccount>;
}
