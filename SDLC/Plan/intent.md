# Krankt-PhotoBooth — Project Intent

- Giai đoạn: 01 — PLAN (Agentic SDLC)
- Phiên bản tài liệu: 1.0 — baseline kế hoạch
- Ngày: 07/12/2026
- Trạng thái: đã lựa chọn công nghệ theo quyền quyết định người dùng giao; chưa triển khai hoặc kiểm chứng bằng prototype.

## 1. Tổng quan và tầm nhìn

Krankt-PhotoBooth là ứng dụng Photobooth trực tuyến trên Web, Android và iOS, giúp người dùng chụp, cá nhân hóa và xuất ảnh kỷ niệm mà không cần đến cửa hàng. Trải nghiệm nhẹ nhàng, sâu lắng, pha chút năng động, màu dịu mắt. Định hướng dự án cá nhân miễn phí, một người phát triển với AI hỗ trợ; mục tiêu MVP trong 2–3 tuần, ngân sách ban đầu ưu tiên 0 đồng (không bảo đảm mọi chi phí bằng 0).

## 2. Vấn đề, mục tiêu và người dùng

- Vấn đề: người dùng muốn tự chụp ảnh Photobooth, chọn nhiều bố cục và khung, lưu ảnh trên thiết bị một cách thuận tiện.
- Mục tiêu: hoàn thành vòng chụp — xem lại — chỉnh sửa — ghép khung — xuất ảnh trên Web và Mobile.
- Đối tượng: người yêu thích chụp ảnh và lưu kỷ niệm, nhóm bạn, cặp đôi; quản trị viên quản lý nội dung.
- Ưu tiên: trải nghiệm chụp ổn định, quyền riêng tư, giao diện nhất quán, chi phí thấp.

## 3. Phạm vi theo phiên bản

Số thứ tự là số chức năng trong danh sách 37 mục do người dùng lựa chọn.

### V1 — MVP (22/37)

| ID | Chức năng |
|---|---|
| 1 | Đăng nhập, đăng ký |
| 3 | Quên mật khẩu |
| 5 | Chụp trực tiếp bằng camera |
| 6 | Chuyển camera trước/sau nếu thiết bị hỗ trợ |
| 7 | Đếm ngược 3s, 5s, 10s |
| 8 | Chụp nhiều ảnh liên tiếp |
| 9 | Chụp lại từng ảnh |
| 10 | Xem trước ảnh |
| 11 | Bộ lọc màu cơ bản |
| 13 | Lật ảnh |
| 18 | Khung Hàn Quốc |
| 19 | Khung Vintage |
| 20 | Khung Minimalist |
| 21 | Khung Polaroid |
| 22 | Khung theo mùa và lễ hội |
| 23 | Khung cặp đôi |
| 25 | Bố cục 2, 3, 4, 6 ảnh |
| 26 | Tải ảnh PNG/JPG |
| 27 | Xuất ảnh chất lượng cao |
| 31 | Dashboard Admin cơ bản trên Web |
| 33 | Quản lý khung ảnh |
| 35 | Quản lý danh mục |

Chức năng hỗ trợ bổ sung: đăng xuất, xác minh email, quyền truy cập camera, xử lý lỗi và hủy phiên chụp, xóa tài khoản/dữ liệu theo cơ chế phù hợp. Đây là yêu cầu vận hành/bảo mật, không tính vào 37 mục ban đầu. Tải lên khung PNG cá nhân là mở rộng tùy thời gian, không phải điều kiện chặn MVP.

### V2 — Mở rộng (14/37)

| ID | Chức năng |
|---|---|
| 2 | Đăng nhập Google |
| 4 | Quản lý thông tin cá nhân |
| 12 | Độ sáng, tương phản |
| 14 | Sticker |
| 15 | Văn bản |
| 16 | Thay đổi màu nền |
| 17 | Thêm ngày tháng |
| 24 | Tự thiết kế khung ảnh (bao gồm tải PNG cá nhân nếu chưa làm) |
| 28 | Bộ sưu tập cá nhân |
| 29 | Lịch sử chụp ảnh |
| 30 | Mã QR tải ảnh |
| 32 | Quản lý người dùng |
| 34 | Quản lý sticker, filter |
| 36 | Thống kê lượt sử dụng |

### V3 — AI (1/37)

- 37: AI xóa nền ảnh, giữ chủ thể.
- Nhánh nghiên cứu bổ sung: xóa người trong ảnh mẫu và tái tạo khung/background (segmentation + inpainting). Đây là bài toán khác với xóa nền; không bảo đảm tái tạo chính xác nội dung bị che khuất. Chỉ sử dụng ảnh/khung có quyền sử dụng.
- Thử nghiệm offline trước; chỉ tích hợp dịch vụ sau khi đạt chất lượng, chi phí và quyền riêng tư phù hợp.

### Ngoài phạm vi hiện tại

Thanh toán, quảng cáo, premium, mạng xã hội, chat, chụp từ xa, máy Photobooth vật lý. Không bắt buộc phát hành lên App Store/Google Play trong 3 tuần; ưu tiên Web công khai nếu đạt cổng chất lượng và bản mobile thử nghiệm.

## 4. Luồng và phân quyền

- User: đăng ký/đăng nhập → trang chủ → chọn bố cục và khung → camera + đếm ngược → chụp → xem lại/chụp lại → chỉnh ảnh → ghép → tải xuống.
- Admin: giao diện Web; quản lý danh mục, khung, dashboard cơ bản; các quyền V2 được bổ sung sau. Không tự cấp quyền Admin từ client. Không mặc định cho Admin xem ảnh riêng tư của người dùng.
- Camera: từ chối quyền, không có camera sau, mất camera hoặc hủy phiên đều có thông báo và phương án quay lại. Chụp trên Web yêu cầu HTTPS hoặc localhost và trình duyệt hỗ trợ.

## 5. Technology Stack đã lựa chọn

| Hạng mục | Công nghệ |
|---|---|
| Frontend | React Native, Expo, TypeScript, React Native Web |
| Routing / UI | Expo Router, StyleSheet, design tokens |
| State | Zustand cho phiên chụp/editor; TanStack Query cho dữ liệu server |
| Backend | Supabase (BaaS), Edge Functions cho nghiệp vụ cần môi trường tin cậy |
| Database / access | PostgreSQL, Supabase JS SDK, SQL migrations, RLS; không cần Prisma/Express ở MVP |
| Authentication | Supabase Auth, email/password, session storage phù hợp nền tảng, custom SMTP trước khi mở đăng ký công khai; Google OAuth V2 |
| Object storage / delivery | Cloudflare R2 Standard là nguồn lưu trữ chính thức cho tài nguyên hình ảnh động. Cloudflare CDN qua custom domain sau phê duyệt. Supabase Storage phục vụ đọc dữ liệu legacy trong chuyển đổi. |
| Camera | expo-camera |
| Photo rendering | @shopify/react-native-skia; CanvasKit trên Web; thử nghiệm export sớm, fallback HTML Canvas trên Web nếu cần |
| Image display / transforms | expo-image, expo-image-manipulator |
| Save | expo-media-library trên mobile; Blob/download trên Web |
| Validation | Zod + kiểm tra phía server và database constraints |
| Testing | Jest, Playwright (Web), Maestro (mobile development build) |
| Git / CI | GitHub, GitHub Actions |
| Deployment | Vercel Hobby cho dự án cá nhân phi thương mại; Expo EAS Build cho bản mobile nếu trong hạn mức |
| Design / AI coding | Google Stitch, Codex, ChatGPT, Gemini |
| AI V3 | Python, FastAPI, rembg (xóa nền); thử nghiệm segmentation/inpainting cho tái tạo khung, kiểm tra giấy phép model weights |

Chọn Expo SDK stable tương thích tại thời điểm khởi tạo, cài package bằng expo install khi phù hợp, khóa phiên bản bằng lockfile. Expo Go dùng cho thử nghiệm nhanh; Development Build bắt buộc khi cần OAuth native hoặc module không có trong Expo Go. Không tuyên bố đã test trên thiết bị.

## 6. Kiến trúc và nguyên tắc dữ liệu

Web/Android/iOS dùng Expo → Supabase Auth/Data API/Edge Functions → PostgreSQL. Edge cấp quyền ghi hoặc đọc private ngắn hạn trên R2. Ảnh công khai đã duyệt dùng R2 và CDN qua custom domain. Dữ liệu B3.03 có đường đọc Supabase Storage legacy trong giai đoạn chuyển đổi. [Kiến trúc lưu trữ](../../docs/storage-architecture.md)

- Chụp, filter, ghép ảnh và xuất ảnh ưu tiên xử lý tại thiết bị từ ảnh gốc; không gửi ảnh gốc lên server mặc định. Ảnh phiên chụp tạm thời được dọn khi kết thúc/hủy phù hợp nền tảng.
- PostgreSQL lưu metadata, object keys, tài khoản tham chiếu, khung, danh mục và dữ liệu nghiệp vụ. File ảnh nằm ở object storage hoặc trên thiết bị theo quyền và phạm vi.
- Khung, sticker, background, thumbnail, banner, avatar và ảnh bộ sưu tập online dùng R2 theo phạm vi phiên bản đã duyệt. Web và mobile lấy asset động qua Image Service với thumbnail, lazy loading và cache. Admin cập nhật khung qua backend xác thực, catalog nhận thay đổi ngay khi lấy lại dữ liệu trên bản app hiện có.
- Production đóng gói artwork giao diện tĩnh đã duyệt. Khung nghiệp vụ và fixture test tách khỏi bundle. Kiểm checksum, khả năng tải và tính nhất quán metadata/refs trước khi bỏ bản cũ. Giữ bản gốc đến khi chuyển đổi được xác minh và hủy dữ liệu được duyệt.
- Chỉ tải ảnh lên cloud khi người dùng chọn lưu bộ sưu tập hoặc tạo QR (V2); ảnh riêng tư, kiểm soát theo chủ sở hữu, có chức năng xóa, QR dùng quyền tải giới hạn thời gian và có thể thu hồi theo cơ chế token server.
- Bật RLS cho metadata exposed. Xác thực role Admin ở server/database và giữ bucket ảnh riêng tư ở chế độ private. Secret/service-role và R2 credential ở server. Log loại bỏ ảnh, token, mật khẩu và signed URL.
- Áp dụng giới hạn kích thước, loại tệp, quota, rate limit; chỉ dùng tài nguyên ảnh có quyền sử dụng.

## 7. Tiêu chí thành công MVP (đề xuất)

1. User đăng ký, xác minh email, đăng nhập, đăng xuất và đặt lại mật khẩu được trên luồng hỗ trợ; cấu hình SMTP trước public launch.
2. Camera xin quyền, chuyển camera nếu có, chụp đúng số ảnh 2/3/4/6, countdown 3/5/10 giây và chụp lại đúng ô.
3. Có ít nhất một mẫu sử dụng được cho mỗi nhóm khung đã chọn; các bố cục được kiểm thử và chỉ hiện khung tương thích.
4. Filter, lật ảnh và preview nhất quán với file thành phẩm; PNG/JPG xuất được, mục tiêu cạnh dài 2400 px với nguồn đủ độ phân giải, không kéo giãn sai tỷ lệ; kiểm chứng bằng prototype và chốt kích thước từng layout ở DESIGN.
5. Tải file trên Web và lưu vào thư viện Mobile (khi được cấp quyền); thông báo khi thất bại.
6. Admin quản lý khung/danh mục qua Web; User thường bị từ chối thao tác Admin kể cả gọi API trực tiếp.
7. Test Web desktop/mobile browser và thiết bị Android, iOS khi có thiết bị; ghi rõ nền tảng chưa kiểm thử. Không có lỗi nghiêm trọng đã biết, lỗi dữ liệu riêng tư hoặc mất ảnh trong luồng chuẩn trước khi mở công khai.
8. CI chạy lint, typecheck, unit test và web build; test E2E luồng chính; chỉ deploy sau review và kiểm thử.

## 8. Rủi ro và ràng buộc

- Expo Go không hỗ trợ mọi native library/OAuth: dùng Development Build theo nhu cầu.
- Rendering và camera khác nhau giữa nền tảng: prototype ngay đầu BUILD; test chất lượng xuất từ ảnh gốc; tách adapter nền tảng khi cần.
- Ngân sách ưu tiên Supabase Free và R2 Standard trong hạn mức. Theo dõi dung lượng, request, cache và các phí tài khoản trước khi phê duyệt phát hành. Email xác thực công khai cần SMTP riêng. EAS, domain và store có thể phát sinh chi phí. [Hạn mức và cấu hình R2](../../docs/cloudflare-r2-setup.md)
- Khối lượng MVP lớn: ưu tiên camera/export/auth và bảo mật; giảm số mẫu khung và hoãn chức năng không thiết yếu nếu vượt tiến độ, cập nhật intent trước khi đổi phạm vi.
- AI có thể sai, tốn tài nguyên hoặc có giấy phép hạn chế: không đưa vào đường găng MVP.
- Chưa kiểm tra trực tiếp mã nguồn hay màn hình Stitch; chưa xác nhận thiết bị iOS để kiểm thử. Không xem kế hoạch là kết quả đã thực hiện.

## 9. Roadmap mục tiêu (21 ngày)

- Tuần 1: PLAN → DESIGN (spec.md), review Stitch, prototype camera/render trong BUILD, nền tảng dự án/auth.
- Tuần 2: Camera, countdown, capture/retry, frame/filter, preview/export.
- Tuần 3: Admin cơ bản, RLS, kiểm thử liên nền tảng, CI, review, triển khai Web nếu đủ điều kiện, mobile test build nếu khả thi.
- Sau MVP: V2, V3, bảo trì. 21 ngày là mục tiêu, không phải cam kết.

## 10. Agentic SDLC và quy tắc cho AI

1. PLAN: intent.md — nguồn định hướng và phạm vi.
2. DESIGN: spec.md — yêu cầu chức năng/phi chức năng, UI flows, schema, RLS, API, rendering spec, acceptance tests.
3. BUILD: plan + code — chia module, triển khai theo task và acceptance criteria.
4. TEST: evals + CI — regression/security theo nền tảng, gồm PostgreSQL/RLS, R2 staging, CORS/cache và hồi quy xuất ảnh local.
5. DEPLOY: PR review — phê duyệt, migration theo batch, canary, rollback và smoke test CDN/private access.
6. MAINTAIN: theo dõi lỗi/chi phí, cập nhật intent.md khi có yêu cầu mới, quay lại vòng lặp.

AI phải đọc intent.md và spec.md trước khi sửa code, không tự mở rộng phạm vi, không bỏ qua test hay làm yếu RLS để chạy được demo, không commit secrets. Thay đổi quan trọng cần ghi lý do, tác động, cập nhật tài liệu và test. Không xóa hoặc ghi đè dữ liệu thật khi chưa được phép. Báo rõ những test chưa thực hiện, lỗi còn tồn tại và giả định.

## 11. Quyết định và phần để lại cho DESIGN

Đã chọn Supabase thay cho backend tự quản, Expo Go kết hợp Development Build, Skia cho rendering, ưu tiên local-first, chuyển quên mật khẩu từ V2 lên MVP (22/14/1). Không chốt chi tiết database, API, màn hình, màu cuối cùng, model inpainting hoặc phiên bản package tại PLAN. Các chi tiết đó thuộc spec.md và cần kiểm chứng kỹ thuật. Giao diện Stitch tham khảo: https://stitch.google.com/projects/3436699672499069556 (chưa trực tiếp review).

## 12. Nguồn kỹ thuật tham chiếu

- https://docs.expo.dev/versions/latest/sdk/camera/
- https://docs.expo.dev/versions/latest/sdk/skia/
- https://docs.expo.dev/versions/latest/sdk/imagemanipulator/
- https://docs.expo.dev/guides/authentication/
- https://supabase.com/pricing
- https://supabase.com/docs/guides/auth/auth-smtp
- https://supabase.com/docs/guides/security/production-checklist
- https://supabase.com/docs/guides/storage/security/access-control
- https://vercel.com/docs/plans/hobby
- https://github.com/danielgatis/rembg
