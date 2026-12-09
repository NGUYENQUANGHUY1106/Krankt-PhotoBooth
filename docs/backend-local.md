# Backend local · B3.03

Để chạy luồng Home, R2 và Camera Studio trên Web Local hoặc iPhone Expo Go, dùng các lệnh `local:web` và `local:iphone` trong [README](../README.md). Sandbox của hai lệnh ở cổng API 56521 và Mailpit 56524. Nó giữ riêng cấu hình liên kết Supabase Cloud và xác minh 12 ảnh R2 đã có trước khi ghi metadata vào Local.

Tài liệu này mô tả baseline Supabase Storage đã được kiểm chứng. B3.03.EXT bổ sung R2 và giữ lệnh/test Supabase legacy trong thời gian chuyển đổi. [Thiết kế R2](storage-architecture.md) · [Kế hoạch migration](storage-migration-plan.md)

Supabase CLI trong lockfile chạy PostgreSQL 17, Auth, Data API và Storage qua Docker. ID local là `krankt-photobooth-b303`. API ở `http://127.0.0.1:56321`, PostgreSQL ở cổng 56322, Studio ở 56323 và Mailpit ở 56324 khi chạy đủ dịch vụ. [Cách dùng Supabase CLI local](https://supabase.com/docs/guides/local-development)

## Chạy và kiểm tra

```sh
npm ci
npx supabase start
npx supabase test db supabase/migrations/tests/catalog.test.sql
```

Trong PowerShell có thể dùng `npm.cmd` và `npx.cmd`. Chạy Docker trên máy phát triển ở mạng tin cậy và dùng `npx supabase stop` khi xong. Nếu dùng network Docker tùy chỉnh, thêm cùng cờ `--network-id` cho `start` và `test db`.

Audit 08/12/2026 tìm thấy pgTAP ở `supabase/migrations/tests/catalog.test.sql`. Truyền đường dẫn rõ ràng khi chạy suite này. Kiểm lại vị trí test trước khi mở rộng suite ở B3.03.EXT.

Chỉ chạy `npx supabase db reset` khi database local đúng ID ở trên có thể xóa và dựng lại. CLI 3.5 dùng local theo mặc định, còn `--remote` chọn database hosted. SQL seed chứa sáu khung mẫu, phủ bốn layout. Supabase Storage nạp PNG từ `supabase/fixtures/frame-public/` khi start và reset.

Sao chép URL và **publishable key** từ kết quả `npx supabase status` vào `.env.local` theo tên trong `.env.example`. Giữ secret key và URL kết nối PostgreSQL ở môi trường tin cậy. Client được tạo khi gọi `getSupabaseClient()`. B3.04 sẽ cấu hình session Web/native và callback.

Để chạy smoke test, lấy hai key **local** từ `npx supabase status` vào biến tiến trình `PHOTOBOOTH_TEST_SUPABASE_PUBLISHABLE_KEY` và `PHOTOBOOTH_TEST_SUPABASE_SECRET_KEY`. Secret key chỉ dùng trong tiến trình test để tạo và dọn tài khoản/ảnh fixture. Test dùng cổng 56321 cố định, kiểm tra REST/Storage với anon và người dùng thường, rồi kiểm tra MIME và kích thước của 12 PNG.

```sh
node --test tests/integration/backend-local.cjs
npx supabase gen types --schema public
```

Lưu stdout của lệnh gen types ở dạng UTF-8 vào `src/types/database.ts` sau khi áp dụng migrations, rồi chạy `npx oxfmt src/types/database.ts`.

## Quyền và hợp đồng publish

- Anon đọc asset qua URL public khi biết tên file. Catalog cần phiên đã xác thực. RLS chỉ cho người dùng thường thấy khung published có category/layout active và phiên bản hiện hành. Admin ở `private.admin_memberships` có thể quản lý danh mục, metadata và draft đúng quyền. Mọi client trực tiếp bị chặn ghi trạng thái publish và bucket public. Một URL public cũ vẫn có thể dùng sau khi unpublish.
- Khung giữ version đã publish và các slot ở trạng thái bất biến. Chỉnh nội dung khung đã publish bằng version mới. Đổi category/layout đã gắn với lần publish cần tạo khung riêng. Hành vi ẩn category/layout loại dữ liệu khỏi catalog.
- B3.10 cần xác minh JWT caller trước khi gọi `publish_frame(p_actor_id, p_frame_id, p_version_id, p_request_id)` bằng client server-only. Lấy actor từ kết quả xác minh người dùng. Validate byte/MIME, kích thước ảnh, license và slot trước khi copy file đã duyệt từ `frame-drafts` sang `frame-public` với `upsert: false`.
- Hai bucket dùng đường dẫn `<frame UUID>/<version UUID>/thumbnail.png|jpg|webp` và tùy chọn `overlay.png`. RPC khóa frame/version, xác minh lại membership, category, layout, slot và metadata Storage rồi cập nhật pointer trong một transaction và trả version UUID. Byte ảnh và metadata Storage do B3.10 xác minh trước copy.
- Gửi lại cùng request UUID cho đúng actor/frame/version để lấy kết quả cũ. Reuse request UUID với input khác trả `23505`. Actor thiếu quyền trả `42501`. Metadata hoặc asset chưa đạt trả `23514`. B3.10 đảm nhiệm xử lý file orphan sau khi kiểm tra version và tham chiếu, giữ asset published bất biến.
