import * as SecureStore from 'expo-secure-store';
import { authStorage } from '../../src/adapters/auth-storage.native';

jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => 'synthetic-generation') }));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(), setItemAsync: jest.fn(), deleteItemAsync: jest.fn(),
}));

const values = new Map<string, string>();
const read = jest.mocked(SecureStore.getItemAsync);
const write = jest.mocked(SecureStore.setItemAsync);
const remove = jest.mocked(SecureStore.deleteItemAsync);

beforeEach(() => {
  values.clear();
  read.mockReset().mockImplementation(async (key) => values.get(key) ?? null);
  write.mockReset().mockImplementation(async (key, value) => { values.set(key, value); });
  remove.mockReset().mockImplementation(async (key) => { values.delete(key); });
});

test('propagates a SecureStore read error without deleting existing state', async () => {
  values.set('synthetic-session', 'synthetic-generation:1');
  read.mockRejectedValueOnce(new Error('Storage unavailable'));
  await expect(authStorage.getItem('synthetic-session')).rejects.toThrow('Storage unavailable');
  expect(remove).not.toHaveBeenCalled();
});

test('rejects an incomplete secure session and clears all chunks on explicit logout', async () => {
  const data = 'á🌿'.repeat(301);
  await authStorage.setItem('synthetic-session', data);
  await expect(authStorage.getItem('synthetic-session')).resolves.toBe(data);
  values.delete('synthetic-session.synthetic-generation.1');
  await expect(authStorage.getItem('synthetic-session')).rejects.toThrow('Incomplete secure session');
  await authStorage.removeItem('synthetic-session');
  expect(values.size).toBe(0);
});
