# Spike B3.01 · Camera, render và lưu ảnh

Ngày kiểm tra ban đầu 07/12/2026. **B3.01 DONE cho Local Acceptance ngày 08/12/2026.** Phạm vi được duyệt gồm Web Local và các ca người dùng xác nhận trên iPhone 15 Plus. Các ca chưa chạy đi tiếp vào TEST/DEPLOY.

## Phiên bản

| Nhóm | Phiên bản đã cài |
| --- | --- |
| Môi trường Windows 10.0.26200.0 | Node.js 22.13.0, npm 10.9.2, Git 2.47.0.windows.2 |
| Runtime | Expo SDK 58 (`expo` 58.1.1), Expo Router 58.0.34, React / React DOM 19.3.0, React Native 0.88.1, React Native Web 0.21.4 |
| Ảnh và camera | expo-camera 58.0.14, expo-image 58.0.19, expo-image-manipulator 58.0.16, expo-media-library 58.0.14, expo-file-system 58.0.16 |
| Render | React Native Skia 2.14.0, CanvasKit 0.41.0 |
| Chất lượng | TypeScript 6.0.3, ESLint 9.39.5, eslint-config-expo 58.0.4, Jest 30.5.2, jest-expo 58.0.16, Playwright Core 1.65.2 |

Expo SDK 58 là bản stable theo npm registry và trang tải Expo Go, được cài từ template chính thức. Tài liệu SDK đánh dấu các module cần cho native trên Expo Go. Cần Development Build nếu Expo Go trên thiết bị không khớp SDK, module được thay đổi ngoài bản dựng Expo Go hoặc cần kiểm tra các quyền do config plugin của ứng dụng sinh ra. [Expo SDK 58](https://expo.dev/sdk/58) · [Expo Go](https://expo.dev/go) · [Camera](https://docs.expo.dev/versions/v58.0.0/sdk/camera/) · [Skia](https://docs.expo.dev/versions/v58.0.0/sdk/skia/) · [Media Library](https://docs.expo.dev/versions/v58.0.0/sdk/media-library/).

## Lệnh và kết quả

| Lệnh | Kết quả |
| --- | --- |
| `npx expo-doctor` | 20/20, exit 0 |
| `npm run lint` | ESLint đạt, exit 0 |
| `npm run typecheck` | TypeScript strict đạt, exit 0 |
| `npm test` | Jest chạy tuần tự. 1 suite, 4 test hình học / cover, exit 0. Cách gọi `npm test -- --runInBand` cũng đạt. |
| `npx expo export --platform web` | Metro xuất thành công `dist/`. Xác nhận exit 0 khi chạy lại với `--max-workers 1 --output-dir .expo/web-verification`. |
| `npm run test:web` | Chrome headless 158.0.8127.108, exit 0 |
| `npx expo export --platform android --platform ios --dev --no-bytecode --max-workers 2 --output-dir .expo/native-verification` | Tạo hai bundle JavaScript dev có prototype, exit 0. Lần thử tạo Hermes bytecode trong sandbox bị `spawn EPERM`. |

## Ma trận chạy thử

| Nền tảng | Camera, quyền và đổi hướng | Render và lưu |
| --- | --- | --- |
| Windows, Chrome headless 158 | Camera giả lập qua Chromium. Cấp quyền, xem trực tiếp, chụp một ảnh, hiện ảnh chụp và đóng preview camera sau chụp đã qua. Từ chối quyền dùng CDP, thiếu camera dùng danh sách camera giả lập rỗng. Đổi camera vật lý và thu hồi quyền giữa phiên chưa chạy. | Tải WASM từ localhost với HTTP 200 và MIME `application/wasm`. PNG/JPG 1600 × 2400, JPG dải 800 × 2400 và PNG 800 × 2400 từ camera giả lập đều tải thành công. |
| Web desktop, camera thật | Chưa chạy. | Chưa chạy thủ công. |
| Web trên điện thoại | Chưa chạy. | Chưa kiểm tra cơ chế download/share của trình duyệt điện thoại. |
| Android | `DEFERRED` kiểm thiết bị thật. Đã bundle JS dev. | Chuyển runtime Skia, camera và Gallery sang TEST. |
| iOS | Người dùng báo đạt trên iPhone 15 Plus. Cấp quyền camera, preview, chụp, đổi trước/sau, ghép, xuất PNG/JPG và lưu vào thư viện. Lưới 6 ô 1600 × 2400 px và dải 4 ô 800 × 2400 px đạt. | Chưa ghi số phiên bản iOS, loại build, kiểm mirror, từ chối quyền, background, thời gian và bộ nhớ. |

Test trình duyệt kiểm tra byte nhận diện PNG/JPEG, đọc kích thước và pixel độc lập qua trình duyệt, so khớp pixel mẫu với preview, xác nhận màu và vị trí marker đổi khi lọc/lật và pixel lớp khung vẫn giữ nguyên. Fixture lưới dùng sáu ảnh tổng hợp có màu nền và marker bất đối xứng. Khi có ảnh chụp, renderer đọc URI gốc cục bộ. Image Manipulator chỉ tạo thumbnail. Không có yêu cầu HTTP ngoài origin của Metro hoặc yêu cầu ghi gửi ảnh trong luồng kiểm thử.

Một lần chạy headless ghi nhận khoảng 0,7–1,8 giây mỗi lần render, encode và kiểm tra tệp, chưa tính thao tác lưu. JS heap tại cuối luồng thành công là 19,7 MiB. Phép đo này không gồm peak bộ nhớ WASM/native và chưa đại diện cho điện thoại thực.

## Quyết định và phần còn mở

Local Acceptance ghi PASS cho các ca Web giả lập có bằng chứng và các ca người dùng đã thực hiện trên iPhone 15 Plus. Webcam thật, Web điện thoại HTTPS, từ chối quyền/background/mirror chưa có báo cáo đầy đủ và số đo phần cứng còn lại được ghi `DEFERRED` tại [B3.11](../SDLC/Build/tasks/B3.11-integration.md). Heap Chromium thể hiện JavaScript sau export, không thay cho bộ nhớ toàn tiến trình.

- Giữ Skia và CanvasKit. Test pixel ban đầu phát hiện vùng ảnh trống khi giải phóng surface fixture quá sớm. Sửa bằng surface raster offscreen, chuyển fixture sang ảnh PNG độc lập và encode output khi surface còn sống. Kiểm thử pixel và tệp tải lại đã đạt. Fallback HTML Canvas chưa cần trên Chromium đã thử.
- Cần dùng ảnh có chữ để đối chiếu hướng ảnh/mirror từ camera trước và sau trên thiết bị thật. Cần đo thời gian, peak bộ nhớ và kiểm tra quyền lưu ảnh, gồm Android cũ dùng quyền ghi và iOS dùng quyền thêm ảnh.
- `npm audit` báo 22 mục moderate tính cả chuỗi phụ thuộc, 0 high và 0 critical, tập trung vào `glob` / `minimatch` trong toolchain. Lockfile giữ bộ phiên bản Expo/Jest đã kiểm tra.

Thực hiện checklist trong [README](../README.md) trên Web desktop, Web điện thoại, Android và iOS. Ghi model/OS, bản Expo Go hoặc Development Build, trạng thái từng quyền, kích thước tệp đã lưu và ảnh hưởng của việc đổi camera. Cập nhật cổng B3.01 sau khi có kết quả và người dùng phê duyệt.
