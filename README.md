# Krankt-PhotoBooth

Một dự án Expo dùng chung mã React Native và TypeScript cho Web, Android và iOS. B3.01 cung cấp màn hình thử camera và xuất ảnh cục bộ trong chế độ phát triển.

## Chạy dự án

Yêu cầu Node.js 22.13+ hoặc 24.3+, npm, Docker Desktop đang chạy và trình duyệt hiện đại. Chạy tại thư mục chứa `package.json`.

```sh
npm ci
npm run local:web
```

Mở `http://localhost:8081`. Lệnh Local dùng Supabase sandbox với cổng API mặc định là 56521, bổ sung catalog còn thiếu rồi xác minh 12 ảnh R2 đã có và ghi metadata. Camera Web yêu cầu localhost hoặc HTTPS. Nếu bỏ qua lifecycle script của npm khi cài, chạy `npm run postinstall` để chuẩn bị CanvasKit.

Với `local:web` và `local:iphone`, tài khoản mới vào Trang đầu ngay sau khi đăng ký. Supabase sandbox tự xác nhận tài khoản mới và giữ lại email đặt lại mật khẩu qua Mailpit tại `http://127.0.0.1:56524` theo cấu hình mặc định. Lần đầu áp dụng thay đổi, script khởi động lại riêng sandbox nếu cần và giữ dữ liệu hiện có.

Để chạy trên iPhone cùng Wi‑Fi, chạy từ PowerShell rồi quét QR bằng Expo Go tương thích SDK 58. Điện thoại phải truy cập được máy chạy Metro cổng 8083 và cổng API Supabase Local trong mục `[api]` của `.expo/b304-sandbox/supabase/config.toml`. Bạn có thể dùng cùng một tài khoản Local trên Web và iPhone.

```powershell
$DevLanIp = (Get-NetIPConfiguration -InterfaceAlias 'Wi-Fi').IPv4Address.IPAddress
npm.cmd run local:iphone -- $DevLanIp
```

Để chạy đồng thời, giữ terminal Web ở cổng 8081 và chạy lệnh iPhone trong terminal thứ hai. Quét QR có địa chỉ `exp://<IPv4 Wi-Fi>:8083`. Địa chỉ `127.0.0.1:8081` chỉ dùng trên máy tính. Script lấy cổng API từ sandbox và đối chiếu với Supabase CLI trước khi truyền cho ứng dụng. Sau khi đổi cổng API, khởi động lại cả hai phiên Metro và mở lại dự án trong Expo Go.

Nếu máy chạy Metro dùng Ethernet, chọn IPv4 của giao diện Ethernet trên cùng mạng. Cả hai lệnh Local bỏ qua URL Supabase hosted trong `.env.local`. `npm run web` và `npm start` tiếp tục dùng cấu hình môi trường thông thường.

Nếu terminal báo `Docker Engine is unavailable`, mở Docker Desktop và chờ Engine chạy. Trên PowerShell, `docker info --format '{{.OSType}}'` trả về `linux` khi có thể chạy lại lệnh Local.

Nếu Windows dành riêng dải cổng mặc định, chạy `netsh interface ipv4 show excludedportrange protocol=tcp` để chọn các cổng trống. Dừng riêng sandbox với `node node_modules/supabase/dist/supabase.js stop --workdir .expo/b304-sandbox --project-id krankt-photobooth-b304-sandbox` để giữ dữ liệu. Đổi các cổng 56520–56524 trong `.expo/b304-sandbox/supabase/config.toml` rồi chạy lại Metro. Địa chỉ Mailpit dùng cổng trong mục `[local_smtp]` của tệp này.

Nếu Expo Go còn giữ bundle cũ sau một thay đổi module, dừng Metro và chạy `npm.cmd run local:iphone -- $DevLanIp --clear`, sau đó mở lại app bằng QR.

## Kiểm tra luồng người dùng

1. Mở app khi chưa đăng nhập. Màn hình đăng nhập mở tại `/login`.
2. Đăng nhập rồi chuyển qua **Trang đầu**, **Khung ảnh**, **Cách chụp** và **Cài đặt**. Mỗi mục hiển thị nội dung riêng và có trạng thái đang chọn theo route. Trên iPhone, kiểm tra tên ứng dụng, nhãn nút và thanh dưới khi cuộn.
3. Chụp nhanh từ **Trang đầu → Bắt đầu chụp → chọn bố cục → Chụp không khung**. Trong Camera Studio, nhấn **Bật camera**, cấp quyền, chọn hẹn giờ và nhấn **Bắt đầu chụp**. Sau khi đủ ảnh, màn hình xác nhận bàn giao đúng số slot.
4. Chụp với khung từ **Trang đầu → Khám phá khung → mở thumbnail → Dùng khung này**. Nếu đang giữ ảnh của phiên trước, xác nhận bắt đầu phiên mới. Bật camera và kiểm tra overlay, **Đổi camera** nếu thiết bị hỗ trợ, bộ đếm và tiến độ đến khi đủ ảnh.
5. Thử từ chối quyền camera, kiểm tra thông báo rồi cấp lại và nhấn **Thử lại camera**. Vào **Cài đặt → Đăng xuất** và kiểm tra app về đăng nhập.

Sau khi chụp đủ ảnh, mở **Xem ảnh 2** để kiểm tra ảnh lớn và so với bản ghép. Nhấn **Chụp lại ảnh 2**, bật camera rồi thử hủy khi đang đếm ngược. Ảnh cũ phải giữ nguyên. Thử chụp lại lần nữa và kiểm tra chỉ ô thứ hai đổi. **Xác nhận ảnh** mở **Chỉnh sửa ảnh** khi mọi ô có ảnh đọc được.

Trong **Chỉnh sửa ảnh**, chọn **Ảnh 2**, chọn bộ lọc **Đen trắng** và nhấn **Lật ngang ảnh 2**. Chỉ ô thứ hai thay đổi. Thử **Đổi khung** rồi quay lại màn xem ảnh và vào Editor lần nữa. Bộ lọc, hướng ảnh và khung đang chọn phải còn trong phiên.

Ở Editor, nhấn **Xuất ảnh**, chọn PNG hoặc JPG và kích thước, rồi nhấn **Tạo tệp** theo định dạng đã chọn. Kiểm tra tên, kích thước và thời gian kết xuất. Web dùng **Tải ảnh xuống** hoặc **Mở ảnh để lưu**. Trên iPhone nhấn **Lưu vào Ảnh**, cấp quyền nếu iOS yêu cầu, rồi mở ứng dụng Ảnh để xem tệp. Nếu đã từ chối quyền, dùng **Mở Cài đặt** và thử lưu lại. **Bắt đầu phiên mới** yêu cầu xác nhận trước khi xóa ảnh tạm.

## Công cụ development

Mở trực tiếp `/debug/camera` để thử camera và xuất ảnh hoặc `/debug/design` để duyệt UI. `/debug/landing` lưu bản Landing minh họa đã duyệt và `/debug/session` kiểm tra làm mới phiên sau khi đăng nhập. Trong Expo Go có thể mở địa chỉ `exp://<địa-chỉ-Metro>/--/debug/camera`. Các route công cụ chuyển về luồng thường trong bản phát hành.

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

Với `npm run local:web` đang chạy, dùng `node tests/integration/camera-studio-local.cjs` để kiểm từ đăng nhập, chụp ảnh giả lập, Review và Editor đến tải tệp PNG/JPG. Trên máy có webcam, có thể đặt `PHOTOBOOTH_REAL_CAMERA=1` cho bài kiểm tra chụp bằng phần cứng.

`node tests/integration/studio-renderer-pixels.cjs` kiểm pixel của adapter bằng CanvasKit, gồm crop, bộ lọc, lật, EXIF, lớp phủ và kết quả preview so với PNG/JPG.

Sau khi export bản production Web hoặc native, chạy `npm run check:production-images -- <expo-export-dir>`. Cổng này kiểm file ảnh và hash fixture trong bundle. Ảnh nghiệp vụ tải qua R2 tại runtime. Bộ PNG ở `supabase/fixtures/` chỉ dùng cho test local/staging.

Với `npm run local:web` đang chạy, dùng `node tests/integration/auth-local-signup.cjs` để kiểm tra đăng ký Local và email đặt lại mật khẩu. Để kiểm luồng xác minh qua email dùng cấu hình thử có xác minh email và Mailpit. Web dùng URL loopback đã allowlist. Native dùng Development Build đã đăng ký scheme `kranktphotobooth`. Mở email trên trình duyệt hoặc app đã gửi yêu cầu để dùng đúng PKCE verifier. Origin HTTPS của Web cần khớp `EXPO_PUBLIC_AUTH_WEB_ORIGIN`. Phát hành cần áp dụng migration Auth, triển khai Edge Function `delete-account` với `AUTH_ALLOWED_ORIGINS` chính xác, cấu hình allowlist callback và xác minh SMTP theo quy trình DEPLOY.

## Tài liệu

- [Intent](SDLC/Plan/intent.md), [Specification](SDLC/Design/spec.md), [Implementation plan](SDLC/Build/plan.md).
- [Quy trình Codex](AGENTS.md) và [bảng nhiệm vụ](SDLC/Build/TASKS.md). Dùng `Kiểm tra tiến độ`, `Review B3.02` hoặc tham chiếu file task kèm `Thực hiện task này`.
- [Build log](docs/build-log.md) và [Spike report](docs/spike-report.md).
- [Design system Stitch](design/stitch/DESIGN.md) và [đối chiếu thiết kế](docs/design-audit.md).
- [Chạy Supabase local, kiểm thử và tạo DB types](docs/backend-local.md).
- [Kiến trúc lưu trữ R2 và tương thích ảnh hiện có](docs/storage-architecture.md).
