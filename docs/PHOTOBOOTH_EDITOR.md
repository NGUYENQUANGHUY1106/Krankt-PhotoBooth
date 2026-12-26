# Photo Booth Editor · Tự trang trí

## Cách mở và chỉnh sửa

Mở Docker Desktop và chờ Engine chạy. Trong PowerShell tại D:\Photo-Booth, chạy `npm.cmd run local:web`. Đăng nhập Local tại `http://localhost:8081`, chọn bố cục 6 ảnh, chụp đủ ảnh, chọn **Tự trang trí**. **Bỏ qua** dẫn đến editor cơ bản. Route `/studio/decorate` nằm trong nhóm đã đăng nhập. Nếu thiếu phiên hợp lệ, người dùng có thể quay về chọn bố cục.

1. Chọn **Dải 4 ảnh** → **Áp dụng**. Trong **Ảnh**, chạm một thumbnail trong khay rồi chọn ô hoặc kéo thả từ khay trên Web. Hai ảnh đã đặt sẽ đổi chỗ. **Dùng lại ảnh này** tạo bản đặt riêng. Chạm đúp vào ô để cắt, lật, xoay, thu phóng. Chọn **Xong** hoặc **Hủy**.
2. Chọn **Filter** hoặc **Hiệu ứng** và chọn ô. Chỉnh cường độ, giữ xem gốc hoặc dán màu đã sao chép. Trong **Sticker**, tìm `tai tho`, chạm mẫu để thêm, chọn **Thuộc tính** để gắn vào ảnh hoặc chỉnh lớp. Kéo để đặt, dùng góc để đổi cỡ và tay phía trên để xoay. Thử chụm hai ngón trên lớp hoặc vùng trống. Dùng **Chữ** để viết chú thích, thêm ngày và **Vẽ** để ký. Tẩy chỉ sửa nét đang chọn.
3. Trong **Lớp**, chọn thêm, nhóm, đổi tên, khóa, căn hoặc sắp xếp. **Lưới** hiển thị đường cắt, ô và vùng gợi ý cách mép 32 đơn vị thiết kế. Dự án chưa có kích thước máy in. **Mẫu** cho thử phối cảnh, chọn Hủy để bỏ thay đổi tạm. Mặc định thay các lớp của mẫu cũ và giữ trang trí thủ công.
4. **Xem trước** ẩn điều khiển trên giấy. **Hoàn tất** tạo ảnh thật, hiển thị chính tệp sẽ lưu. Chọn toàn tờ hoặc từng ô, chọn định dạng và **Tải ảnh** trên Web hoặc **Lưu ảnh** trên điện thoại. **Sửa tiếp** giữ tài liệu. **Kết thúc phiên** cần xác nhận, xóa ảnh tạm và lịch sử, giữ tệp người dùng đã lưu.
5. Phím tắt Web gồm Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl/Cmd+D, Delete/Backspace, Esc và mũi tên (giữ Shift để dịch 10 đơn vị). Editor nhường phím cho ô nhập và IME.

## Kiến trúc và dữ liệu

Camera → Zustand → Xem lại → Tự trang trí → tài liệu đã chốt → Skia/CanvasKit → kiểm định dạng và kích thước → Blob tải xuống hoặc tệp tạm và Media Library.

- `src/stores/studio-session.ts` giữ ảnh gốc theo slot chụp, giờ chụp, khung ban đầu và thông số màu. Chụp lại thay nguồn ở đúng slot, mọi bản đặt của nguồn đó nhận ảnh mới. Lịch sử editor nâng cao độc lập với editor cơ bản sau lần mở đầu.
- `app/(user)/studio/decorate.tsx` và `src/features/studio/photo-review.tsx` nối hai bước qua Expo Router. Các module sau nằm tại `src/features/decoration/`.
- `document.ts` định nghĩa tài liệu v1, thiết kế, kích thước pixel, ô, crop, bản đặt, biến đổi thuận/nghịch và lịch sử 60 bước. Lớp gắn ảnh theo tọa độ ảnh, lớp giấy theo tỉ lệ tờ. Cả hai chiều lớp chuẩn hóa theo chiều rộng để bảo toàn tỉ lệ. Đổi bố cục giữ ID bản đặt, ảnh dư về khay. `operations.ts` xử lý nét, nhóm, di chuyển, căn, xoay và sắp xếp.
- `desk.ts` quản lý công cụ, bản thử, lựa chọn và lịch sử. Khi chốt thao tác, tài liệu được giữ ngay trong RAM theo phiên. Sửa sau Undo xóa nhánh Redo. Bản tuần tự hóa dùng cho kiểm thử phiên và version, không chứa byte ảnh. Không lưu ảnh hoặc chú thích vào localStorage, IndexedDB hay Cloud. **Tải lại trang hoặc đóng ứng dụng sẽ mất bản tạm**. Chỉ lưu tùy chọn yêu thích theo ID có sẵn. Khi hết chỗ, vẫn xuất được từ RAM.
- `editor.tsx`, `photos.tsx`, `art-panel.tsx`, `layers.tsx`, `controls.tsx` dùng React Native và token Stitch. `stage.tsx` nhận thao tác, hiển thị zoom, thước và tay nắm riêng. `drag.web.tsx` nối kéo thả HTML5 và bàn phím. Native sử dụng chạm và gesture responder.
- `render.ts`, `graphics.ts`, `pixels.ts`, `load[.web].ts` giải mã ảnh qua Skia, áp crop/xoay/lật, sáng và màu, Booth144 trên bản sao pixel, hiệu ứng theo seed, lớp gắn ảnh trong vùng clip ô, ghép trên giấy, vẽ khung và lớp toàn tờ. Khung R2 dùng snapshot và khóa hình học. Cache một ảnh nguồn, 480 path và tối đa 20 mục raster với ngân sách khoảng 12 triệu pixel trừ ảnh đơn lớn. Hủy kết quả cũ khi đổi revision. Preview tương tác giảm độ phân giải nên hạt, khử răng cưa và chi tiết mảnh có thể khác ở mức pixel. Bản hoàn tất dùng đúng tệp đã mã hóa.
- `images.ts`, `imports.ts` chờ font trước khi đo chữ. Nhận PNG, JPG, WebP cá nhân, kiểm header và giải mã, tối đa 10 MiB, 16 triệu pixel và 8192 px mỗi chiều. Không nhận SVG người dùng. `finish.tsx` tạo PNG, JPEG 95%, WebP trên Web và tên tệp theo thời điểm, số thứ tự. Ảnh lẻ dùng kích thước ô, bỏ giấy, khung và lớp toàn tờ. Nền trong suốt cho PNG khi được chọn, JPEG phủ màu giấy. Chưa có luồng máy in, thanh toán, QR, album hay chia sẻ.
- Ảnh trực tuyến của Admin vẫn qua Image Service và R2. Sticker, nét vẽ, viền và nền có sẵn sinh bằng lệnh vector trên thiết bị, không nhập tệp khung nghiệp vụ vào bundle. Không tải ảnh camera lên server.

## Tài nguyên và cách mở rộng

| Thành phần | Nguồn và hướng dẫn |
|---|---|
| 240 sticker gốc, 16 nhóm × 15, 0 nhập bên ngoài | Trong `stickers.ts` thêm tên duy nhất, path, màu và từ khóa cho vùng 100 × 100. Catalog sinh ID, nhóm, tỉ lệ, vùng nhìn, đường dẫn vector, quyền đổi màu và nguồn/giấy phép `original`. Xem bảng `.expo/editor/stickers.png`. Khi tăng số lượng, cập nhật kích thước bảng và kỳ vọng test. |
| 13 bố cục | Bổ sung `designs`, quy tắc `boxes` nếu không phải lưới đều. Chỉ dùng `classic` khi khớp hợp đồng khung. Kiểm đổi ô và xuất đúng kích thước. |
| 24 viền vector thuộc 8 chủ đề, 12 mẫu phối | Thêm `trims` và lệnh vẽ trong `graphics.frame`. Dòng `recipes` trong `styles.ts` gồm tên, hai sticker, nhãn, chỉ số viền, nền, màu giấy, màu điểm và kiểu chữ. `applyRecipe` tạo các lớp sửa được. Có 9 nền, thêm trong suốt và ảnh cá nhân. |
| 8 kiểu trình bày từ 4 tệp font | Be Vietnam Pro, Playfair Display và Caveat theo SIL OFL. Thêm font có quyền nhúng và giấy phép vào `assets/fonts`, đăng ký trong theme, nạp trong `images.ready`, mở rộng `fonts`, `faces` và `label`. Kiểm dấu và font dự phòng. |
| 144 filter và các màu cơ bản | Xem [hệ thống filter](PHOTOBOOTH_FILTER_SYSTEM.md). Thêm ID và tham số trong `src/features/filters/presets.ts` theo nguồn được duyệt, kiểm LUT, màu trung tính, thumbnail và pixel. |
| Icon và thư viện | Material Symbols Outlined của Google, Apache 2.0, subset 39 biểu tượng theo `src/components/icon.tsx`. Giữ LICENSE cạnh font. Expo Asset đọc font, Expo Document Picker chọn ảnh cá nhân, cả hai theo MIT. Dùng lại React Native Skia, Expo Image. |

## Chạy kiểm thử

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
node tests/integration/editor-art.cjs
node tests/integration/studio-renderer-pixels.cjs
npx.cmd expo-doctor
npx.cmd expo export --platform all --output-dir .expo/editor-all --max-workers 2
npm.cmd run check:production-images -- .expo/editor-all
```

Mở terminal khác với Metro Web 8081 và Supabase sandbox Local đã sẵn sàng.

```powershell
node tests/integration/decoration-local.cjs
$env:DPR = '2'
node tests/integration/decoration-local.cjs
Remove-Item Env:DPR
```

Playwright dùng Chrome, camera giả lập và tài khoản test tạm trong sandbox loopback. Ảnh chụp màn hình và tệp tải thử ở `.expo/editor/` được Git bỏ qua.

## Bằng chứng nghiệm thu Local · 23–24/12/2026

J là Jest trong `tests/unit/decoration.test.ts`. K là CanvasKit thật trong `tests/integration/editor-art.cjs`. W là Chrome Playwright trong `tests/integration/decoration-local.cjs`. Đạt chỉ áp dụng cho phạm vi được mô tả.

| Ca | Kết quả | Bằng chứng |
|---|---|---|
| E01 | Đạt | W chụp 6, Bỏ qua, đợi bản ghép editor cơ bản rồi quay về Xem lại. |
| E02 | Đạt | W chọn dải 4, chuyển ảnh 6 vào ô 2, chụp lại và giữ tai thỏ. J kiểm thứ tự và khay. |
| E03 | Đạt | W dùng lại ảnh, lật và chỉnh màu từng ô. J kiểm bản đặt độc lập, crop khác, cùng nguồn. |
| E04 | Đạt | J so vị trí tai và chú thích khi đổi chỗ. W gắn Tai thỏ, chèn chữ nhiều dòng và đổi lưới. |
| E05 | Đạt | J so tài liệu dải 4 → lưới 2 × 2 → cặp 2, undo/redo và lấy lại từ khay. W đổi ba bố cục. |
| E06 | Đạt | J kiểm hit-test, nhóm, quay, vị trí và undo. K dựng 30 lớp. W nhóm, khóa, ẩn, xoay, xóa và kiểm số lượng sau undo. |
| E07 | Đạt | J kiểm 6 chuỗi tìm kiếm. W tìm tai tho, chọn yêu thích, tải PNG 120 × 60. K so pixel ảnh dưới phần trong suốt. |
| E08 | Đạt | K render hai dòng có dấu với 8 kiểu và từ chối glyph thiếu. W nhập tiếng Việt, đổi serif, chèn ngày, tải PNG. |
| E09 | Đạt | W chọn vẽ bằng chạm, kéo bằng chuột ở 200%, tẩy, chuyển viewport dọc/ngang rồi undo/redo. K so pixel lớp dưới. Chưa xoay máy thật. |
| E10 | Đạt | W kéo cường độ Seoul Cream 12 bước, đổi sang Blueprint, đặt 0%, mặc định 80%, xóa bộ lọc. J so màu trung tính. Hồi quy renderer kiểm Blueprint 0/50/100%. |
| E11 | Đạt | W áp toàn bộ, bỏ riêng ô 1, ô 2 vẫn 80%. K so lớp trang trí và nền sau màu, hồi quy kiểm overlay. Không có QR. |
| E12 | Đạt | W thử ba mẫu, hủy, áp một mẫu và undo. J so số lớp và trạng thái đầu. |
| E13 | Đạt | W quay về, mở lại, giả lập QuotaExceededError khi ghi yêu thích, thấy cảnh báo và vẫn xuất được. J kiểm serialization sai phiên. Ảnh chỉ giữ trong RAM. |
| E14 | Đạt | W DPR 1 và 2 xuất 1600 × 1600. Hai PNG cùng tài liệu tại DPR 1, zoom 125% và 100% có lưới trùng pixel. K dùng bốn góc bất đối xứng, PNG trùng toàn bộ byte, JPEG sai số trung bình 0,505 trên thang 255, kiểm alpha và ảnh lẻ. |
| E15 | Đạt | W bấm hai lần, chỉ một Blob PNG. Sửa tiếp, tải lại và so hai bản PNG giải mã. |
| E16 | Đạt | W kết thúc, chụp bộ Duo mới, lớp trống và undo bị khóa. J kiểm xóa history và ảnh nhập. |
| E17 | Đạt | W nhập ảnh sai định dạng và quá 10 MiB. K từ chối chiều rộng 50000 px, ID sai và glyph thiếu. Phiên vẫn dùng được. |
| E18 | Đạt | W kiểm chiều rộng trang và vị trí Hoàn tất tại 360 × 800, 390 × 844, 768 × 1024, 1366 × 768 và 1920 × 1080. |
| E19 | Không áp dụng | Dự án chưa có luồng in, QR hoặc album. Đã xem tệp thật, không gửi lệnh in. |
| E20 | Đạt | W mở lại nhiều lần, kiểm số listener bàn phím và kéo liên tục. K kiểm AbortSignal. Chưa đo độ bền kiosk dài hạn. |

### Hiệu năng và phần chưa kiểm thử

Windows, Node 22.13.0. Trong lượt Chrome chạy cùng build, từ bấm Tự trang trí đến khi xuất hiện ảnh là 2.130 ms khi mở từ 6 ảnh và 1.293 ms lúc mở lại bố cục 4 ô sau khi chụp lại. Số đo Playwright gồm thời gian chờ Metro.

Trong lượt CanvasKit chạy đồng thời với build, 4 ô lấy từ ảnh mốc 160 × 160, 30 lớp sticker, render 20 lần sau khi làm nóng cache. Thời gian trung vị dựng lại ảnh 480 × 480 khi thay vị trí một lớp là 70 ms. Xuất PNG 1600 × 1600 mất 1.941 ms. Đo cả mã hóa, chưa gồm giải mã ảnh vào view hay độ trễ từ ngón tay tới màn hình thật. Tác vụ nặng còn chạy trên luồng JS, kéo nhiều lớp trên máy yếu có thể giật.

Còn kiểm webcam thật, Safari, bàn phím tiếng Việt trên điện thoại, xoay máy, hai ngón và bút cảm ứng. Trên Expo Go, kiểm quyền camera, chọn PNG hoặc JPEG xoay EXIF, nhập tên, lưu vào thư viện, từ chối quyền rồi thử lại, chuyển nền và kiểm bộ nhớ khi dùng lâu. Không dùng kiểm thử iPhone cũ làm bằng chứng của công cụ mới.
