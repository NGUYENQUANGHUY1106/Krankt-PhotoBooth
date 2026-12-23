# Bộ lọc Photo Booth

Bản mở rộng B3.08 dùng 144 màu trong gói PhotoBooth_144_Filters.zip do người dùng cung cấp. Bộ chọn có 149 lựa chọn khi tính cả Original và bốn màu cũ Ấm, Lạnh, Đen trắng, Cổ điển. Mỗi nhóm mới có 12 màu.

| STT | Nhóm | STT | Nhóm |
|---|---|---|---|
| 01 | Chân dung | 07 | Tông lạnh |
| 02 | Hàn Quốc | 08 | Thiên nhiên |
| 03 | Pastel | 09 | Điện ảnh |
| 04 | Phim hoài cổ | 10 | Y2K & Neon |
| 05 | Ảnh lấy liền | 11 | Đơn sắc |
| 06 | Nắng ấm | 12 | Hai màu |

## Cách sử dụng

Mở Docker Desktop, đợi Docker Engine sẵn sàng rồi chạy `npm.cmd run local:web` trong thư mục dự án trên Windows. Mở http://localhost:8081, đăng nhập, chọn bố cục và khung hoặc chụp không khung.

1. Trong Camera Studio, nhấn **Bật camera** rồi **Bộ lọc · Original**. Chọn nhóm Hàn Quốc rồi Seoul Cream. Lựa chọn có hiệu lực ngay. Nút **Áp dụng** đóng bảng và trở lại vùng chụp.
2. Cường độ mặc định là 80%. Thử kéo về 0%, 50% và 100%. Giữ nút xem ảnh gốc bằng chuột, chạm hoặc phím cách để so sánh. Thả nút để trở về màu đã chọn. Nhấn **Xóa bộ lọc** để giữ Original.
3. Nhấn trái tim để lưu hoặc bỏ yêu thích. Thử tìm `han quoc`, `portrait`, `den trang` hoặc ID `seoul-cream`. Danh mục và ảnh nhỏ cuộn ngang. Tab gần đây giữ tối đa 12 ID, mới nhất ở đầu.
4. Bắt đầu chụp. Có thể đổi màu giữa hai lần chụp. Khi chụp lại, màu ban đầu của ô được giữ đến khi chụp thay thế thành công. Hủy sẽ giữ nguyên ô cũ.
5. Trong Review, chọn **Xác nhận ảnh**. Trong Editor, chọn số ảnh, chọn màu, lật ảnh hoặc đổi khung. **Áp dụng cho tất cả** đồng bộ màu và cường độ, giữ hướng lật riêng của từng ô. Trên desktop, thanh Trước / Sau điều chỉnh phần ảnh gốc hiển thị.
6. Nhấn **Xuất ảnh**, chọn PNG/JPG, tạo tệp rồi tải hoặc lưu tùy nền tảng. Hãy lưu trước khi tải lại trang.

## Cấu trúc và luồng dữ liệu

| Đường dẫn trong src | Trách nhiệm |
|---|---|
| features/filters/presets.ts | ID, tên, nhóm, đường dẫn đối chiếu và tham số gốc của 144 công thức |
| features/filters/catalog.ts | Gộp năm lựa chọn cũ, tìm kiếm không dấu, từ khóa Anh/Việt, lọc và sắp gần đây |
| features/filters/engine.ts | Tạo và lưu bảng tra màu RGB, nội suy, trộn cường độ |
| features/filters/filter-panel.tsx | Danh mục, thẻ ảnh thật, yêu thích, so sánh và nút áp dụng |
| features/filters/preferences.ts | Lưu danh sách ID theo thiết bị qua adapter lưu trữ có sẵn |
| features/filters/previews.ts, display-photos.ts | Chuẩn bị nguồn ảnh nhỏ, hiển thị màu từng ô trong Camera và Review |
| adapters/studio-camera-preview.web.tsx, live-filter.web.ts | Video gốc, ảnh mẫu, shader WebGL2 hoặc Canvas 2D |
| adapters/studio-camera-preview.tsx | Kiểu adapter và CameraView của Expo Go |
| adapters/percentage.tsx, percentage.web.tsx | Thanh kéo native và điều khiển range hỗ trợ bàn phím trên Web |
| types/studio-edit.ts, stores/studio-session.ts | Kiểu màu, cường độ, màu cho lần chụp kế tiếp và chỉnh sửa theo ô |
| features/studio/camera-studio.tsx, photo-review.tsx, photo-editor.tsx | Màn hình tích hợp, so sánh và chuyển trạng thái trong phiên |
| adapters/filter-pixels.ts, studio-renderer.ts | Skia đọc pixel sRGB của ô, xử lý màu rồi ghép, vẽ overlay và mã hóa |

Zustand giữ URI gốc và thiết lập màu riêng. Tại thời điểm màn trập mở, store lấy màu và cường độ hiện tại. Một thao tác thay đổi trong lúc chờ mã hóa JPEG chỉ có hiệu lực cho lần chụp tiếp theo. Ảnh nhỏ phục vụ hiển thị. Editor và Export luôn dựng lại từ URI gốc qua cùng scene, kể cả sau khi chụp lại.

Skia đọc ảnh, xử lý hướng, cắt giữa theo tỷ lệ ô, lật nếu cần và áp màu cho phần ảnh. Renderer ghép các ô rồi vẽ overlay cuối cùng. Kết quả HQ là 1600 × 2400 cho 2 hoặc 6 ô, 800 × 2400 cho 3 hoặc 4 ô. Chỉ giảm kích thước xuất khi người dùng chọn. Ứng dụng chưa có đường in, sticker người dùng, chữ tùy chỉnh hoặc QR để kiểm chứng.

## Vì sao dùng bảng tra 3D

Với mỗi màu, hàm `table` tính trước 17 × 17 × 17 = 4.913 điểm RGB trong miền sRGB 0–1. Mỗi điểm có ba số Float32. Kênh đỏ nằm liền nhau, tiếp theo là xanh lá rồi xanh dương. Chỉ số bắt đầu là `3 × (R + 17 × G + 289 × B)`. Hai màu dùng hai đầu màu và độ sáng, các nhóm còn lại dùng ánh sáng, tương phản, độ bão hòa, fade và sắc độ vùng tối/sáng.

Với mỗi pixel, chia ba kênh cho 255 rồi nhân 16 để tìm ô trong khối. Nội suy tuyến tính qua tám đỉnh gần nhất lần lượt theo ba trục. Khi thanh trượt là 80%, hệ số a là 0,8. Kết quả mỗi kênh bằng `round(gốc × (1 − a) + màu LUT × a)` khi cùng thang 0–255. Giữ nguyên alpha. Xem trước GPU lấy tọa độ tâm texel bằng `(rgb × 16 + 0,5) / 17`. Cả hai đường xử lý dùng cùng bảng. Dữ liệu .cube chỉ dùng đối chiếu, không áp thêm lần nữa.

## Hiệu năng và quyền riêng tư

- Camera Web chỉ chạy một màu. GPU dùng một texture video và một texture LUT 3D. Thay texture màu khi đổi ID. Canvas 2D dùng lại canvas, khởi đầu với cạnh dài tối đa 640 px và hạ tiếp nếu xử lý chậm. Kích thước video đầu vào khi chụp độc lập với giới hạn này.
- Ưu tiên [requestVideoFrameCallback](https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement/requestVideoFrameCallback), dự phòng requestAnimationFrame. Dừng callback, stream và giải phóng tài nguyên GL khi tháo preview. Mỗi ô chỉ xử lý theo kích thước đích. Editor đợi 65 ms khi đổi nhanh và hủy kết quả cũ.
- Tối đa 24 LUT trong cache. FlatList chỉ dựng một cửa sổ thẻ. Mỗi ảnh mẫu 112 × 112 được giải mã một lần cho danh sách và cache tối đa 36 bản màu. Thẻ minh họa cường độ 100%. Ảnh mẫu trên Web lấy khi camera mở, do đó có thể khác biểu cảm hiện tại.
- Chỉ hai danh sách ID được lưu dưới khóa `krankt.filters.v1` trên trình duyệt hoặc SecureStore. Nếu lưu thất bại, giao diện báo và tiếp tục trong RAM. Đây là tùy chọn chung cho thiết bị. Không ghi ảnh vào bộ nhớ tùy chọn, không gửi ảnh lên R2, Supabase hay dịch vụ bên ngoài.

## Bảo trì và giấy phép

Nguồn công thức là `booth144.js` và `catalog.json`. Theo HUONG_DAN.md trong ZIP, tác giả cho phép dùng, sửa và tích hợp miễn phí trong dự án cá nhân hoặc thương mại. Giữ thông tin nguồn khi chia sẻ lại. Không nhúng HTML demo, sao chép ảnh bên ngoài hay phân phối bộ .cube. Expo, React Native và React Native Skia dùng giấy phép MIT, Skia/CanvasKit có giấy phép BSD và các thông báo phụ thuộc đi kèm. Không cài thêm gói hoặc dịch vụ.

- Để thêm màu cùng họ, thêm một dòng trong presets.ts với ID duy nhất, tên, nhóm, path và params đúng mẫu. Kiểu BoothId tự cập nhật. Dòng thường có 10 số, dòng hai màu có 4 số và 2 mã RGB sáu ký tự. Một LUT ngoài bất kỳ không thể biểu diễn chính xác chỉ bằng cách đoán các tham số này.
- Nhóm mới xuất hiện theo thứ tự đầu tiên trong presets.ts. Bổ sung từ khóa trong `terms` của catalog.ts. Kiểm bản quyền và đo màu trước khi thêm.
- Khi sửa màu, giữ nguyên ID nếu muốn giữ liên kết yêu thích. Khi xóa, xóa bản ghi và cập nhật test. Danh sách đã lưu loại ID không còn hợp lệ khi đọc. Kiểm lại tổng số và tạo lại giá trị đối chiếu bằng engine gốc đã duyệt khi thay dữ liệu, tránh tự dùng kết quả cần kiểm để làm chuẩn.

## Kiểm thử

Chạy các lệnh sau ở thư mục dự án trong khi Web Local, Chrome và Supabase sandbox hoạt động. Playwright tạo rồi dọn tài khoản thử cục bộ.

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
node tests/integration/studio-renderer-pixels.cjs
node tests/integration/filters-local.cjs
node tests/integration/camera-studio-local.cjs
node tests/integration/studio-native-bundle.cjs http://localhost:8081
npx.cmd expo export --platform web
npm.cmd run check:production-images -- dist
```

Jest kiểm ID, nhóm, tham số, alpha, tìm kiếm, Zustand và SHA-256 của 576 mẫu RGBA từ engine gốc. CanvasKit kiểm pixel PNG/JPG ở nhiều cường độ, lật và overlay. Playwright đo số khung hình đã vẽ trong hai giây bằng Chrome và camera giả lập. Kiểm thiết bị thật cần ghi rõ thiết bị, OS, độ phân giải, quyền và kiểm tệp tải hoặc lưu.

## Giới hạn

Web có màu trực tiếp. CameraView của [expo-camera](https://docs.expo.dev/versions/latest/sdk/camera/) trong SDK 58 không đưa luồng pixel liên tục vào JavaScript qua adapter hiện tại. Trên Expo Go nhấn **Chụp mẫu thử màu** khi camera đang sẵn sàng để lấy một ảnh thử riêng. Ứng dụng dọn tệp tạm sau khi tạo ảnh mẫu trong RAM. Camera vẫn hiển thị màu gốc. Muốn áp LUT trực tiếp lên từng khung hình native cần phê duyệt giải pháp xử lý luồng native và kiểm thử bằng Development Build.

Kết quả xem trước có thể khác từng pixel do kích thước, JPEG, không gian màu thiết bị và GPU. Dữ liệu nguồn thiết kế cho SDR sRGB. Chưa có phép đo bộ nhớ dài hạn hoặc hiệu năng máy thật. Xem [nhật ký kiểm thử](build-log.md) để phân biệt bundle, giả lập và phần cứng.
