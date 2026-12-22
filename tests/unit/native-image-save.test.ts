import { requestPermissionsAsync, Asset } from 'expo-media-library';
import { Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { prepareLocalImage } from '../../src/adapters/media-save';
import { removeTemporaryImage } from '../../src/adapters/local-image';
import { PhotoPermissionError } from '../../src/types/local-image-save';

const mockDeleteFolder = jest.fn();
const mockWriteFile = jest.fn();
jest.mock('react-native', () => ({ Platform: { OS: 'ios', Version: 18 } }));
jest.mock('expo-media-library', () => ({ requestPermissionsAsync: jest.fn(), Asset: { create: jest.fn() } }));
jest.mock('expo-file-system', () => ({
  Paths: { cache: { createDirectory: jest.fn(() => ({ delete: mockDeleteFolder })) } },
  File: jest.fn((_folder, name: string) => ({
    uri: `file:///test-cache/${name}`, create: jest.fn(), write: mockWriteFile,
  })),
}));
jest.mock('../../src/adapters/local-image', () => ({ removeTemporaryImage: jest.fn() }));

const bytes = Uint8Array.of(137, 80, 78, 71);
const filename = 'krankt-photobooth-20261209-080706.png';
const permission = jest.mocked(requestPermissionsAsync);
const create = jest.mocked(Asset.create);
const activePlatform = Platform as { OS: string; Version: number };

beforeEach(() => {
  jest.clearAllMocks();
  activePlatform.OS = 'ios';
  activePlatform.Version = 18;
  permission.mockResolvedValue({ granted: true } as Awaited<ReturnType<typeof permission>>);
  create.mockResolvedValue({} as Awaited<ReturnType<typeof create>>);
});

test('requests iOS add-only access and a denied save keeps prepared bytes for a later retry', async () => {
  permission.mockResolvedValueOnce({ granted: false } as Awaited<ReturnType<typeof permission>>);
  const image = prepareLocalImage(bytes, filename, 'image/png');
  await expect(image.save()).rejects.toBeInstanceOf(PhotoPermissionError);
  expect(permission).toHaveBeenCalledWith(true);
  expect(Paths.cache.createDirectory).not.toHaveBeenCalled();
  await expect(image.save()).resolves.toBe('saved');
  expect(mockWriteFile).toHaveBeenCalledWith(bytes);
  expect(create).toHaveBeenCalledWith(`file:///test-cache/${filename}`);
  expect(removeTemporaryImage).toHaveBeenCalledWith(`file:///test-cache/${filename}`);
  expect(mockDeleteFolder).toHaveBeenCalledTimes(1);
});

test('Android 29+ skips the legacy permission prompt and cleans temporary output when saving fails', async () => {
  activePlatform.OS = 'android';
  activePlatform.Version = 29;
  create.mockRejectedValueOnce(new Error('Synthetic gallery write failure'));
  await expect(prepareLocalImage(bytes, filename, 'image/png').save()).rejects.toThrow('gallery write failure');
  expect(permission).not.toHaveBeenCalled();
  expect(removeTemporaryImage).toHaveBeenCalledWith(`file:///test-cache/${filename}`);
  expect(mockDeleteFolder).toHaveBeenCalledTimes(1);
});

test('legacy Android requests the write permission before using the gallery', async () => {
  activePlatform.OS = 'android';
  activePlatform.Version = 28;
  await expect(prepareLocalImage(bytes, filename, 'image/png').save()).resolves.toBe('saved');
  expect(permission).toHaveBeenCalledWith(true);
  expect(create).toHaveBeenCalledTimes(1);
});

test('does not create a file when the user leaves while the permission prompt is pending', async () => {
  const controller = new AbortController();
  permission.mockImplementationOnce(async () => {
    controller.abort();
    return { granted: true } as Awaited<ReturnType<typeof permission>>;
  });
  await expect(prepareLocalImage(bytes, filename, 'image/png').save(controller.signal)).rejects.toThrow('Đã hủy lưu ảnh');
  expect(Paths.cache.createDirectory).not.toHaveBeenCalled();
  expect(create).not.toHaveBeenCalled();
});
