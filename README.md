# Krankt-PhotoBooth

Một dự án Expo dùng chung mã React Native và TypeScript cho Web, Android và iOS. B3.01 cung cấp màn hình thử camera và xuất ảnh cục bộ trong chế độ phát triển.

## Chạy dự án

Yêu cầu Node.js 22.13+ hoặc 24.3+, npm và trình duyệt hiện đại. Chạy tại thư mục chứa `package.json`.

```sh
npm ci
npm run web
```

Mở địa chỉ localhost mà Metro in ra. Ở cuối trang, chọn **Mở prototype B3.01** để thử camera và xuất ảnh hoặc **Xem UI B3.02** để duyệt biểu mẫu, bố cục studio và các trạng thái. Camera Web yêu cầu localhost hoặc HTTPS. `npm ci` dùng CanvasKit từ phiên bản Skia trong lockfile và tự chuẩn bị WASM cục bộ. Nếu bỏ qua lifecycle script của npm, chạy `npm run postinstall` trước khi mở Web.

Để chạy trên điện thoại, dùng `npm start -- --go` và quét QR bằng Expo Go tương thích SDK 58. Điện thoại và máy chạy Metro cần cùng mạng hoặc có đường kết nối tới nhau. Trên Windows, nếu PowerShell chặn npm script shim, dùng `npm.cmd` và `npx.cmd`.

Prototype chạy ngay sau cài đặt. Dùng `.env.example` để thiết lập biến môi trường công khai khi tích hợp Supabase.

## Kiểm tra thủ công

1. Mở prototype. Dùng ảnh mẫu để xuất PNG và JPG trước khi bật camera. Kiểm tra tệp lưới sáu ô có kích thước 1600 × 2400 và dải bốn ô có kích thước 800 × 2400.
2. Bật lọc đen trắng và lật ngang. So sánh bản xem trước với tệp đã xuất. Hai vạch sáng và tối trong từng ô đổi bên khi lật, vạch khung dưới cùng giữ nguyên.
3. Chọn **Bật camera**, cấp quyền, đợi hình trực tiếp rồi chụp. Kiểm tra ảnh vừa chụp và ảnh ghép. Với máy có camera trước/sau, đổi nguồn và chụp một vật có chữ để đối chiếu hướng ảnh. Kiểm tra camera tắt khi thoát prototype hoặc đưa app xuống nền.
4. Lặp lại với quyền camera bị từ chối. Trên Web có thể thử với camera bị rút hoặc bị vô hiệu hóa. Kiểm tra thông báo và xuất được từ ảnh mẫu sau lỗi.
5. Web kiểm tra tệp trong Downloads và thử thêm trình duyệt điện thoại qua HTTPS. Android kiểm tra Gallery/Photos. iOS chấp nhận hoặc từ chối quyền thêm ảnh vào Photos rồi thử lại sau khi đổi quyền trong Settings. Mở tệp đã lưu để kiểm tra định dạng và kích thước.

Nếu Expo Go trên thiết bị không khớp SDK hoặc cần xác nhận cấu hình quyền riêng của ứng dụng, dùng [Development Build](https://docs.expo.dev/develop/development-builds/introduction/). Trên máy đã có Android SDK, có thể cài `expo-dev-client` bằng `npx expo install expo-dev-client`, chạy `npx expo run:android`, rồi `npx expo start --dev-client`. Với iOS dùng `npx expo run:ios` trên macOS có Xcode. [Expo Go SDK 58](https://expo.dev/go).

## Kiểm tra tự động

```sh
npx expo-doctor
npm run lint
npm run typecheck
npm test
npx expo export --platform web
```

Với Metro Web đang lắng nghe trên cổng 8081 và Chrome đã cài, chạy `npm run test:web` ở terminal khác. Có thể đặt `PHOTOBOOTH_WEB_URL` nếu Metro dùng cổng khác và `PHOTOBOOTH_CHROMIUM_CHANNEL=msedge` nếu dùng Microsoft Edge. Test dùng camera giả lập và ảnh mẫu xác định, sau đó đọc tệp tải xuống để kiểm tra định dạng, kích thước và pixel.

`npm run test:ui` kiểm tra bố cục responsive, phím tắt hộp thoại, biểu mẫu, lựa chọn layout/filter và trạng thái trên Chrome. Ảnh chụp kiểm thử nằm trong `.expo/b302-screenshots/`.

Sau khi export bản production Web hoặc native, chạy `npm run check:production-images -- <expo-export-dir>`. Cổng này kiểm file ảnh và hash fixture trong bundle. Ảnh nghiệp vụ tải qua R2 tại runtime. Bộ PNG ở `supabase/fixtures/` chỉ dùng cho test local/staging.

Để kiểm Auth, dùng stack Supabase local có Mailpit và bật xác minh email. Web dùng URL loopback đã allowlist. Native dùng Development Build đã đăng ký scheme `kranktphotobooth`. Mở email trên trình duyệt hoặc app đã gửi yêu cầu để dùng đúng PKCE verifier. Origin HTTPS của Web cần khớp `EXPO_PUBLIC_AUTH_WEB_ORIGIN`. Phát hành cần áp dụng migration Auth, triển khai Edge Function `delete-account` với `AUTH_ALLOWED_ORIGINS` chính xác, cấu hình allowlist callback và xác minh SMTP theo quy trình DEPLOY.

## Tài liệu

- [Intent](SDLC/Plan/intent.md), [Specification](SDLC/Design/spec.md), [Implementation plan](SDLC/Build/plan.md).
- [Quy trình Codex](AGENTS.md) và [bảng nhiệm vụ](SDLC/Build/TASKS.md). Dùng `Kiểm tra tiến độ`, `Review B3.02` hoặc tham chiếu file task kèm `Thực hiện task này`.
- [Build log](docs/build-log.md) và [Spike report](docs/spike-report.md).
- [Design system Stitch](design/stitch/DESIGN.md) và [đối chiếu thiết kế](docs/design-audit.md).
- [Chạy Supabase local, kiểm thử và tạo DB types](docs/backend-local.md).
- [Kiến trúc lưu trữ R2 và tương thích ảnh hiện có](docs/storage-architecture.md).
