# Build log

## 07/12/2026 · B3.01

Thư mục ban đầu chỉ chứa ba tài liệu dưới `SDLC/`. Tạo app ở ngay `D:\Photo-Booth` dựa trên template Expo `default@sdk-58`. Đã gỡ thư mục template tạm sau khi lấy cấu hình cần thiết. Bản gốc và bản sao ở root của intent/spec có cùng SHA-256. Cập nhật tiến độ trong `plan.md` và bản đã có tại `SDLC/Build/plan.md`. Git có sẵn nhưng workspace chưa là repository.

| Phần | Tệp tạo hoặc cập nhật |
| --- | --- |
| Router | `app/_layout.tsx`, `app/index.tsx` |
| Prototype | `src/features/prototype/{entry.tsx,entry.web.tsx,camera-panel.tsx,prototype-screen.tsx,layout.ts}` |
| Adapter và theme | `src/adapters/{camera.ts,local-image.ts,renderer.ts,media-save.ts,media-save.web.ts}`, `src/theme/colors.ts` |
| Cấu hình | `app.json`, `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.js`, `jest.config.js`, `.env.example`, `.gitignore` |
| Kiểm thử | `tests/unit/layout.test.ts`, `tests/integration/prototype-web.cjs` |
| Tài liệu | `README.md`, hai bản `plan.md`, bản sao `intent.md` và `spec.md`, `docs/build-log.md`, `docs/spike-report.md` |

Luồng prototype bao phủ một phần AT03, AT07, AT08 và AT09. Mã Camera, Skia, lưu ảnh và preview nằm trong các module B3.01. Phiên thử giữ một ảnh gốc ở bộ nhớ/cache và dùng lại qua các ô. Hình xem trước và tệp xuất dùng chung hình học, filter và flip. Cấu hình Supabase ở mức placeholder, vì spike chạy cục bộ.

Bundler Expo export Web thành công. Bundle release đã được kiểm tra để xác nhận không có entry prototype hay loader CanvasKit. Expo vẫn copy tệp WASM tĩnh ~8,1 MB vào kết quả export vì công cụ setup của Skia đặt nó trong `public/`. Trình duyệt release không yêu cầu tệp này.

Khắc phục các lỗi trong khi triển khai gồm API quyền của phiên bản camera được cài, khai báo kiểu Jest cho TypeScript 6 và vòng đời pixel của fixture CanvasKit. Workflow PowerShell dùng `npm.cmd` và `npx.cmd` vì execution policy chặn shim `.ps1`. Quyền sandbox mặc định chặn tải npm và chạy Chrome headless. Hai thao tác hoàn tất với quyền chạy phù hợp. Chi tiết test, lệnh, nền tảng và kết quả xem [spike report](spike-report.md).

## 07/12/2026 · B3.02

Đọc dự án Stitch `3436699672499069556`, manifest Design System, 22 HTML và 12 ảnh nhúng riêng biệt. Giữ màu kem, cranberry, forest green và antique gold của nguồn. Dùng asset font cục bộ với `expo-font` 58.0.12, layout React Native StyleSheet và ảnh minh họa từ Stitch. Landing khách, 404 và bản duyệt component dev là các điểm kiểm tra của nhiệm vụ. Hai bản plan đồng bộ về nội dung, đường dẫn tương đối khác theo vị trí. Intent, spec và mã prototype B3.01 không đổi.

| Phần | Tệp tạo hoặc cập nhật |
|---|---|
| Điểm vào | `app/index.tsx`, `app/_layout.tsx`, `app/+not-found.tsx` |
| Thành phần dùng chung | `src/components/{actions,cards,feedback,fields,icon,layout,navigation}.tsx` |
| Tính năng giao diện | `src/features/landing/landing-screen.tsx`, `src/features/design-review/design-review-screen.tsx` |
| Token và tài nguyên | `src/theme/{tokens,fonts,use-reduced-motion}.ts`, `assets/fonts/`, `design/stitch/{source-tokens.json,screen-index.json,media/}` |
| Cấu hình và kiểm thử | `app.json`, `package.json`, `package-lock.json`, `tests/integration/design-foundation-web.cjs` |
| Tài liệu | `README.md`, `plan.md`, `SDLC/Build/plan.md`, `docs/{design-audit,build-log}.md`, `design/stitch/DESIGN.md` |

| Lệnh hoặc phép kiểm | Kết quả |
|---|---|
| `npm run lint`, `npm run typecheck` | Exit 0 |
| `npm test` | Exit 0, 4/4 Jest |
| `npx expo-doctor` | Exit 0, 20/20 |
| `npx expo export --platform web --max-workers 2` | Exit 0, `dist/`. Bundle release loại cả prototype và bản duyệt UI. |
| `npm run test:ui` | Exit 0, Chrome 158 headless ở 320/390/768/1280 px. Hero, font, nav, touch target, modal focus/Tab/Escape, trường nhập, lưới 2 × 3, lựa chọn filter, trạng thái phản hồi và 404. |
| `npm run test:web` | Exit 0, hồi quy B3.01 với camera giả lập, CanvasKit, kiểm tra pixel và tải PNG/JPG. |
| `npx expo export --platform android --platform ios --dev --no-bytecode --max-workers 2 --output-dir .expo/b302-native` | Exit 0, hai bundle JavaScript dev với asset font/ảnh. ADB không có thiết bị kết nối. Chưa chạy trên phần cứng. |
| Đo tương phản token | Chữ chính trên kem 12,27:1, chữ phụ 6,86:1, CTA trắng trên cranberry 8,65:1, lỗi trên nền giấy 6,36:1. Kiểm tra thêm keyboard focus ở hộp thoại Web. |

Đã xem ảnh chạy Web ở Mobile và Desktop. Ảnh kiểm chứng phát hiện chồng panel ở chiều hẹp và hình lưới 6 ô sai hàng. Đã sửa flex cho cột và xác nhận thứ tự panel cùng tọa độ 2 × 3 trong browser test. Kiểm tra thiết bị thật và ký duyệt thiết kế còn mở. Các thiết kế thiếu của MVP, filter/điều hướng vượt phạm vi và quyền phát hành artwork được ghi trong [đối chiếu Stitch](design-audit.md).

## 08/12/2026 · Thiết lập quản lý task

Tạo [AGENTS.md](../AGENTS.md), [TASKS.md](../SDLC/Build/TASKS.md) và 11 tệp task chi tiết với 56 subtask. Chọn bản Intent, Spec và Plan trong SDLC làm nguồn chính. Ba bản root giữ nội dung cũ và có liên kết dẫn tới bản chính. Trạng thái dùng TASKS, bằng chứng theo lượt dùng build log và checkbox chi tiết dùng tệp task.

Tại mốc chuyển đổi, B3.01 giữ `BLOCKED` do thiếu kiểm thử thiết bị. B3.02 chuyển cách ghi lịch sử `VERIFIED` sang `READY_FOR_REVIEW` theo bộ trạng thái mới, dựa trên bằng chứng Web/bundle dev và việc còn chờ nghiệm thu. B3.03–B3.11 giữ `TODO`. Lượt này kiểm tra tài liệu, phụ thuộc, liên kết và tính toàn vẹn mã hiện có. Kết quả kiểm thử app trong hai mục trên là bằng chứng đã lưu tại các lượt tương ứng.

## 08/12/2026 · Nghiệm thu B3.02

Người dùng phê duyệt nền tảng UI bằng lệnh `Nghiệm thu B3.02`. Đối chiếu checklist 4/4, 22 Screen ID và khoảng trống UI, bằng chứng Web responsive ở 320/390/768/1280 px, keyboard/focus, 404 và hồi quy prototype B3.01. Đã kiểm tra bundle Web production hiện có và xác nhận có cả hai bundle JS dev Android/iOS.

Trên Windows 10.0.26200.0 với Node.js 22.13.0, chạy lại `npm.cmd run lint`, `npm.cmd run typecheck` và `npm.cmd test`. Cả ba exit 0, Jest đạt 4/4. Kết quả Expo Doctor, Playwright và export ghi ở mục B3.02 ngày 07/12. Android/iOS ở mức xác minh bundle JS dev, chưa chạy UI trên điện thoại thật. Quyền sử dụng artwork trước khi phát hành vẫn được theo dõi trong [Design Audit](design-audit.md).

Chuyển B3.02 sang `DONE` trong [TASKS.md](../SDLC/Build/TASKS.md) và lưu quyết định tại [tệp B3.02](../SDLC/Build/tasks/B3.02-ui-foundation.md). B3.01 vẫn `BLOCKED` ở cổng thiết bị. B3.03 là task khả dụng kế tiếp và vẫn ở `TODO`.

## 08/12/2026 · B3.03

Dùng Supabase CLI 3.5.0, PostgreSQL 17.12 và Docker Desktop trên Windows, Node.js 22.13.0 và npm 10.9.2. Package lockfile ghi Supabase JS 2.120.0, Zod 4.6.7 và URL polyfill 4.0.0. ID disposable được xác minh là `krankt-photobooth-b303`, Data API qua `127.0.0.1:56321` và PostgreSQL qua `127.0.0.1:56322`. Stack kiểm thử chạy DB, Auth, Data API và Storage, với Studio, Edge Runtime, Mailpit, Imgproxy và Supavisor được loại khỏi lượt chạy. Đã dừng riêng stack này và giữ backup local sau kiểm thử. Nhánh Supabase `main` trên Dashboard là production. Lượt này chỉ chạy migration trên Supabase local.

| Phần | Tệp tạo hoặc cập nhật |
|---|---|
| Schema và quyền | `supabase/config.toml`, `supabase/migrations/20261208000100_catalog.sql`, `supabase/migrations/20261208000200_frame_storage_publish.sql` |
| Seed | `supabase/seed.sql`, `supabase/fixtures/README.md`, 12 PNG trong `supabase/fixtures/frame-public/` |
| Client, types và môi trường | `src/lib/{supabase,backend-error}.ts`, `src/schemas/supabase-env.ts`, `src/types/database.ts`, `.env.example`, `.gitignore`, `package.json`, `package-lock.json` |
| Kiểm thử | `supabase/tests/catalog.test.sql`, `tests/integration/backend-local.cjs`, `tests/unit/backend.test.ts` |
| Tài liệu | `README.md`, `docs/{backend-local,build-log}.md`, `SDLC/Build/TASKS.md`, `SDLC/Build/tasks/B3.03-database-backend.md` |

| Lệnh hoặc phép kiểm | Kết quả |
|---|---|
| `npx supabase start` và `npx supabase db reset` | Exit 0 trên Docker local. Áp dụng hai migration theo thứ tự, chạy seed và tải lại 12 PNG sau reset. Sáu khung mẫu phủ sáu category và bốn layout 2/3/4/6. |
| `npx supabase test db --network-id krankt-b303-loopback` | Exit 0, 43/43 pgTAP trên PostgreSQL local. Bao gồm anon/user/admin, own-profile, draft, private membership, publish quyền tối thiểu, geometry, phiên bản bất biến, replay và thu hồi membership. Cờ network khớp network khi start. |
| `node --test tests/integration/backend-local.cjs` | Exit 0, 3/3 HTTP qua Auth, PostgREST và Storage local. Kiểm tra AT11 với người dùng thường, anon bị chặn catalog/RPC và tải đúng 12 PNG qua URL public. Fixture auth và file draft được dọn sau test. |
| `npx supabase gen types --schema public` | Exit 0 sau reset. Định dạng bằng `oxfmt` và kiểm tra TypeScript với kiểu sinh từ schema. |
| `npm run lint`, `npm run typecheck` | Exit 0 cho cả hai. |
| `npm test` | Exit 0, 14/14 Jest, gồm validation env và ánh xạ lỗi. |
| `npx expo-doctor` | Exit 0, 20/20. |
| `npx expo export --platform web --max-workers 2 --output-dir .expo/b303-web` | Exit 0, bundle Web production. |

Chọn tài nguyên hình học tổng hợp CC0 để fixture có thể phân phối cùng repo. Giữ toàn bộ ảnh mẫu theo UUID khung/version và giữ category/layout của khung đã publish để snapshot nhất quán. RPC `publish_frame` chỉ cấp quyền cho service role và kiểm tra lại membership, danh mục, layout, slot, MIME và kích thước byte từ metadata Storage trong transaction đổi pointer. B3.10 chịu trách nhiệm xác minh JWT, giải mã byte ảnh, kiểm tra license, điều phối Storage, archive và unpublish. Web export xác minh build, còn thiết bị thật, hosted Supabase và orchestration B3.10 nằm ngoài phép thử này. [Hợp đồng publish và hướng dẫn local](backend-local.md) · [Giấy phép fixture](../supabase/fixtures/README.md)

B3.03 đạt 6/6 checklist và ở `READY_FOR_REVIEW`. B3.04 chờ nghiệm thu B3.03. [TASKS](../SDLC/Build/TASKS.md) · [Checklist B3.03](../SDLC/Build/tasks/B3.03-database-backend.md)

## 08/12/2026 · Thay đổi kiến trúc Cloudflare R2

Người dùng yêu cầu chuyển ảnh trực tuyến mới sang R2 Standard và báo hai migration B3.03 đã được áp dụng lên Supabase Cloud. Lượt này đọc repo và đối chiếu SHA-256 local của hai migration trước và sau chỉnh tài liệu. Chuẩn bị metadata additive, Edge cấp PUT/GET theo role, immutable keys, legacy reader, quota, cache, copy theo checksum và rollback. Ledger publish giữ kết quả đã commit, còn lease riêng giúp tránh RPC cũ trả thành công cho lần thử R2 đang chạy. Stitch và luồng chụp/render/export giữ theo baseline. [Kiến trúc](storage-architecture.md) · [Thiết lập Cloudflare](cloudflare-r2-setup.md) · [Migration và rollback](storage-migration-plan.md)

Đã cập nhật `AGENTS.md`, Intent, Spec, Build plan và TASKS tại SDLC, các tệp task B3.03/04/05/08/09/10/11, `README.md`, `docs/backend-local.md` và `.env.example`. Cập nhật dependencies của B3.05/B3.10/B3.11 và ghi gói dự kiến cho Edge Functions. Package manifest và lockfile giữ phiên bản của B3.03 trong lượt thiết kế này. Bổ sung cổng R2 ở B4 TEST và B5 DEPLOY. Ba bản root Intent/Spec/Plan là bản lưu lịch sử có link đến bản chính.

Kiểm tra lần này gồm audit tệp local, checksum migration, 214 liên kết Markdown, checklist 14/65 và `git diff --check`. pgTAP hiện ở `supabase/migrations/tests/catalog.test.sql`, khác vị trí lúc chạy baseline B3.03. Đã xác minh CLI chấp nhận truyền đường dẫn suite và cập nhật hướng dẫn. Các lệnh DB, test R2, kiểm build/runtime và thiết bị thật thuộc lượt thực thi sau. B3.03 giữ `READY_FOR_REVIEW` 6/6. B3.03.EXT ở `TODO` 1/9, có bằng chứng audit, chờ `Thực hiện B3.03.EXT`. [TASKS](../SDLC/Build/TASKS.md) · [Task R2](../SDLC/Build/tasks/B3.03.EXT-cloudflare-r2.md)
