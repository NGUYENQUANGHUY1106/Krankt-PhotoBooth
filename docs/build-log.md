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

## 08/12/2026 · Thực hiện B3.03.EXT

Thêm `supabase/migrations/20261208000300_frame_r2_storage.sql`, không đổi checksum hai migration B3.03. Migration mới thêm manifest R2, upload intents, lease publish và RPC service-only. Khóa request dùng chung với ledger legacy. Client không ghi trực tiếp manifest. `supabase/functions/frame-storage/` chứa adapter, handler, kiểm file, tạo thumbnail, importer và các bài test Deno. `src/lib/frame-images.ts` resolve cả bộ refs R2/legacy theo version, có cache key và giới hạn prefetch. Cập nhật `src/types/database.ts`, `tsconfig.json`, `supabase/config.toml`, `.env.example` và checklist. SDK AWS và decoder được pin riêng bằng `deno.lock`.

| Phép kiểm | Kết quả |
|---|---|
| Supabase CLI 3.5.0 và PostgreSQL 17.12 | `migration up` trên local B3.03 đã có 6 published pointer. Tạo lại local disposable `krankt-photobooth-b303ext-fresh` và seed. `supabase gen types`, 43 pgTAP legacy và 28 pgTAP R2 đạt. |
| `node --test tests/integration/backend-local.cjs` | 3/3 HTTP legacy sau nâng schema. |
| Deno 2.9.6 | Edge và importer qua `deno check`. 4/4 test SDK ký header/TTL, decoder PNG/JPEG/WebP, fixture và mô phỏng retry/cleanup. Dry run đọc đủ 12 ảnh qua CLI. |
| Tích hợp local RustFS 1.0.3 | Qua kiểm thử Auth, PostgREST, S3 và import 12 ảnh với dữ liệu tổng hợp. |
| Cloudflare R2 Development/Staging | PUT ký MIME đúng đạt, sai MIME bị từ chối, ghi đè trả `412`, GET private không ký bị từ chối, URL hết hạn bị từ chối. Retry publish trả cùng version. GET công khai đủ 12 PNG, SHA-256 khớp. CLI import lặp lại giữ 12 object. Auth, dữ liệu app và RPC của lượt này chạy trên Supabase local. |
| CORS staging và lifecycle | OPTIONS upload từ `http://localhost:8081` và origin ngoài danh sách đều trả `403`. Chromium 158 hiển thị PNG R2 ở viewport 1280 và 390 px, còn fetch cross-origin không qua. Token runtime trả `403 AccessDenied` khi đọc bucket CORS/lifecycle. |
| Kiểm app | Lint, TypeScript, Jest 17/17, Expo Doctor 20/20, Expo Web export và bundle JS dev Android/iOS đạt. Tám bundle không chứa giá trị credential R2 trong cấu hình local. Web production cũng không có marker SDK S3 hoặc entry camera dev. |
| Hồi quy B3.01 | Chrome 158 headless với camera giả lập đạt permission denied/unavailable, CanvasKit, pixel kiểm chứng và PNG/JPG 1600 × 2400, 800 × 2400. ADB không có thiết bị. Chưa chạy Android/iOS thật. |

Tệp `supabase/functions/.env.local` chưa có trên máy và khớp ignore rule. Dùng `.env.local` ở root sau khi kiểm ignored/untracked và so đúng account/bucket staging. Credential giữ trong tiến trình. Cloud chỉ giữ 12 fixture đã cấp phép, object kiểm JWT/publish ngắn hạn đã dọn. Supabase Cloud giữ nguyên lịch sử migration và Edge Function triển khai theo phê duyệt riêng. Khi thử cập nhật CORS lần đầu, hệ thống tự động chặn thao tác thay đổi cấu hình staging. Người dùng sau đó đã cho phép thêm đúng origin nhưng credential hiện tại từ chối đọc cấu hình, nên chưa thể bảo toàn rule hiện có khi ghi. [Hướng dẫn staging](cloudflare-r2-setup.md)

B3.03.EXT có 5/9 subtask đã kiểm chứng. Giữ `BLOCKED` cho CORS/lifecycle và thiết bị thật. B3.03 giữ trạng thái riêng `READY_FOR_REVIEW`. [TASKS](../SDLC/Build/TASKS.md) · [Checklist B3.03.EXT](../SDLC/Build/tasks/B3.03.EXT-cloudflare-r2.md)

### 08/12/2026 · Kiểm lại cấu hình R2 staging

Private preflight cho PUT mang `Content-Type` và `If-None-Match` từ `http://localhost:8081` trả `204` và đúng `Access-Control-Allow-Origin`. Origin ngoài danh sách trả `403`. Chrome trên origin Expo fetch được PNG 800 × 2400 từ public R2, HTTP `200`, nhận `Cache-Control: public, max-age=31536000, immutable`. Fetch từ origin ngoài danh sách bị chặn. Kết quả này xác minh CORS và header cache trên `r2.dev`. Cache qua CDN custom domain còn mở.

Hai lượt probe dùng một PNG tổng hợp mới ở mỗi prefix `drafts/incoming/` và `drafts/verified/`. Cả hai object đọc được sau PUT, nhưng HEAD và GET không có `x-amz-expiration`. Quyền runtime đọc lifecycle vẫn trả `403` ở cả hai bucket. Đã xóa chính xác bốn object probe. Chưa xác nhận rule 7 ngày đang có hiệu lực và giữ B3.03.EXT `BLOCKED` 5/9. [TASKS](../SDLC/Build/TASKS.md)

### 08/12/2026 · Lifecycle hoạt động và bàn giao kiểm thiết bị

Sau khi người dùng bật rule trên `krankt-private` staging, mẫu `drafts/incoming/` tải lên mới trả `x-amz-expiration` với `rule-id="expire-draft-incoming-after-7-day"` và hạn `15/12/2026 13:51:44` giờ Việt Nam, đúng 168 giờ từ `Last-Modified`. HEAD/GET của mẫu `drafts/verified/` trả `200` và không có expiration. Đã dọn đúng hai PNG. Token runtime vẫn trả `403` ở API đọc danh sách rule, nên lượt probe xác minh hiệu lực trên object. Giữ nguyên cấu hình bucket và Default Multipart Abort Rule.

Thêm `src/features/prototype/r2-fixture-check.tsx` cho prototype dev, chỉ tải hai ảnh CC0 sau khi nhấn nút. Tái dùng resolver trong `src/lib/frame-images.ts`. Chrome 158 ở viewport 390 px tải qua `expo-image` được thumbnail 100 × 300 và overlay 800 × 2400, xác nhận PNG alpha và lần fetch R2 thứ hai dùng cache trình duyệt qua CDP. Hồi quy camera giả lập và lưu PNG/JPG qua `npm run test:web` đạt. Cache edge của CDN custom domain thuộc B5.

`npm run lint`, `npm run typecheck` và Jest 17/17 đạt. Web production export không chứa nút dev, hash fixture R2 hoặc marker SDK server. Bundle JS dev Android/iOS có fixture, chưa chạy trên thiết bị thật. Đã nâng B3.03.EXT lên `BLOCKED` 7/9. .08 chờ Android/iOS thật và .09 chờ đủ bằng chứng để nghiệm thu. [TASKS](../SDLC/Build/TASKS.md) · [Hướng dẫn test điện thoại](cloudflare-r2-setup.md#kiểm-thử-android-và-ios-trên-thiết-bị-thật)

### 08/12/2026 · Kết quả iPhone 15 Plus

Người dùng báo cả ba mục trong checklist B3.03.EXT đều đạt trên iPhone 15 Plus gồm tải thumbnail và overlay R2, mở lại ảnh khi offline và lưu PNG/JPG. Báo cáo chưa kèm phiên bản iOS, loại cache hoặc kích thước file đo được. `adb devices -l` chưa thấy thiết bị Android kết nối. B3.03.EXT ở `BLOCKED` 7/9, chờ kết quả Android thật cho .08 và nghiệm thu cho .09. [Checklist B3.03.EXT](../SDLC/Build/tasks/B3.03.EXT-cloudflare-r2.md)

### 08/12/2026 · Quy tắc ảnh động và đối soát fixture R2

Rà soát 12 PNG CC0 trong `supabase/fixtures/frame-public/` và 5 JPG tại `design/stitch/media/`. Sáu cặp PNG tiếp tục phục vụ tự động kiểm thử đủ sáu nhóm và bốn bố cục. Landing giữ hai hình hero tĩnh và dùng sơ đồ bố cục React Native thay cho ba ảnh minh họa khung Stitch. Ba ảnh Stitch được giữ làm tham chiếu thiết kế và cho bản duyệt dev khi có sử dụng. Chưa có xác nhận quyền để dùng các ảnh này làm khung nghiệp vụ. Đã đối chiếu nguồn Home Mobile và Desktop qua Stitch MCP. [Audit ảnh](storage-architecture.md) · [Audit thiết kế](design-audit.md)

| Kiểm tra | Kết quả |
|---|---|
| Import staging và manifest local | Dry run thấy 6 phiên bản và 12 PNG. `import-fixtures.ts --apply` tải đủ 12 object từ R2 staging, kiểm HEAD, GET qua S3, GET công khai và SHA-256 trước khi ghi manifest. Đọc trực tiếp PostgreSQL local xác nhận 12/12 dòng khớp object key, MIME, số byte, kích thước và hash. Giữ nguyên nguồn local và legacy. |
| Kiểm mã, Expo và Deno | `npm run lint`, `npm run typecheck`, Jest 17/17, Expo Doctor 20/20 và Deno 4/4 đạt. Ca âm trong Deno xác nhận response public sai hash chặn ghi manifest. |
| Export production và cổng ảnh | `expo export --platform web` và `expo export --platform android --platform ios` với Hermes bytecode đạt. `npm run check:production-images` đạt trên cả ba nền tảng. Ca âm xác nhận script từ chối PNG fixture khi có mặt dưới tên khác trong thư mục xuất thử. |
| Web mô phỏng | `npm run test:ui` đạt ở 320, 390, 768 và 1280 px, gồm dialog của thẻ minh họa và keyboard focus. `npm run test:web` đạt với camera giả lập, CanvasKit, quyền bị từ chối, thiếu camera và tải PNG/JPG. |
| Thiết bị thật | Dùng báo cáo iPhone 15 Plus nêu trên. Android SDK có ADB và danh sách thiết bị trống. Native export xác nhận bundle, chưa xác nhận hành vi trên Android thật. |

Hợp đồng bổ sung quy định R2 là nguồn ảnh động, PostgreSQL giữ key và metadata, Web/Mobile đọc qua Image Service với cache, lazy loading và thumbnail. B3.05 tích hợp catalog tại runtime. B3.10 yêu cầu backend xác thực cho thêm, sửa và xóa khung, có ca nghiệm thu khung mới trên bản app hiện hành. B3.11 kiểm hồi quy quyền riêng tư camera, còn cổng B5 kiểm ảnh production. Lượt này chỉ ghi metadata vào Supabase local. Chưa áp dụng migration, deploy hoặc chuyển dữ liệu trên production. B3.03.EXT giữ `BLOCKED` 7/9. [TASKS](../SDLC/Build/TASKS.md) · [Luồng Admin](../SDLC/Build/tasks/B3.10-admin-system.md) · [Kế hoạch cutover](storage-migration-plan.md)

## 08/12/2026 · B3.04 kiểm tra điều kiện bắt đầu

B3.02 đã nghiệm thu. B3.03 có 6/6 subtask có bằng chứng local và đang ở `READY_FOR_REVIEW`. B3.04 ở `BLOCKED` 0/8 theo dependency yêu cầu cả hai task đạt `DONE`. Đã yêu cầu nghiệm thu B3.03 và duyệt phương án dùng Design System B3.02 cho các thiết kế còn thiếu. [TASKS](../SDLC/Build/TASKS.md) · [Checklist B3.04](../SDLC/Build/tasks/B3.04-authentication.md)

Đọc HTML qua Stitch MCP của Login Desktop/Mobile và Register, Verify, Forgot, Reset Mobile. Các màn có tham chiếu hỗ trợ form email/mật khẩu và xác minh/khôi phục. Spec giới hạn phạm vi ở email/mật khẩu. Stitch còn thiếu Desktop cho bốn form Mobile và thiếu Callback, Settings, Forbidden. Lint, TypeScript và Jest 17/17 đạt trên mã nguồn hiện hành. Docker local phản hồi, danh sách ADB trống. Chưa triển khai hoặc chạy kiểm thử các luồng B3.04. [Đối chiếu thiết kế](design-audit.md)

### 08/12/2026 · Nghiệm thu B3.03 và báo cáo thiết bị

Người dùng nghiệm thu B3.03 trong phạm vi DB & Backend đã kiểm chứng và duyệt Design System B3.02 cùng bố cục Login Desktop cho các màn Auth còn thiếu. B3.04 dùng Auth, PostgreSQL và RLS của B3.03. R2 không nằm trên đường chạy xác thực V1. [TASKS](../SDLC/Build/TASKS.md)

Người dùng gửi báo cáo 14/14 PASS có tiêu đề Android nhưng ghi model iPhone 15 Plus. Bằng chứng được ghi cho iOS thật. Cả cấp quyền camera, preview, chụp, đổi camera trước/sau, thumbnail/overlay R2, alpha, cache offline, ghép khung, xuất PNG và JPG, lưu thư viện, lưới 1600 × 2400 và dải 800 × 2400 đều đạt theo báo cáo. Chưa có số phiên bản iOS, loại build, loại cache hoặc số byte tệp. B3.01 vẫn `BLOCKED` 3/5. B3.03.EXT vẫn `BLOCKED` 7/9. [Spike report](spike-report.md) · [B3.03.EXT](../SDLC/Build/tasks/B3.03.EXT-cloudflare-r2.md)

Review tĩnh B3.03.EXT phát hiện quota của upload chỉ đối soát số byte sau khi R2 đã nhận PUT. Presigned PUT hiện ký `Content-Type` và `If-None-Match`, còn độ dài được so với reservation ở finalize. Cần xác thực giới hạn lúc ghi, rồi thử PUT vượt reservation từ client thật trên staging. Review chưa thử gửi object quá cỡ và chưa thay đổi code B3.03.EXT. [Presigner](../supabase/functions/frame-storage/storage.ts) · [Finalize](../supabase/functions/frame-storage/handler.ts)

### 08/12/2026 · B3.03.EXT giới hạn kích thước PUT

Presigner ràng buộc số byte, MIME và PUT một lần cùng TTL 120 giây. Migration local `20261208000500_r2_upload_quota.sql` giữ quyền Admin, bổ sung quota byte theo tài khoản, tổng staging và dung lượng khung được DB quản lý, cùng tốc độ 5/phút. Finalize đối chiếu số byte, MIME và SHA-256 của bản verified. Object không hợp lệ giữ ở incoming cho cleanup sau hết reservation và khoảng đệm năm phút. Lifecycle 7 ngày hiện hành giữ vai trò dự phòng. Đã xóa đúng object probe do lượt thử tạo.

R2 staging trả 403 cho ba ca khác số byte hoặc MIME, Chromium gửi Blob có chiều dài chuẩn cho hai PUT đồng thời nhận 200 và 412. HEAD/GET khớp số byte/MIME/SHA-256. Trên PostgREST local, tám reservation đồng thời cho cùng tài khoản cho năm HTTP 200 và ba HTTP 429. Deno 4/4 và pgTAP 76/76 đạt. Native upload chưa kiểm. Nếu HTTP client native không hỗ trợ body có độ dài cố định, dùng backend xác thực đếm byte theo stream trước khi ghi R2. Không áp dụng migration, cấu hình bucket hoặc deploy Edge lên production. [Checklist R2](../SDLC/Build/tasks/B3.03.EXT-cloudflare-r2.md) · [Cloudflare R2 Presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)

### 08/12/2026 · B3.04 triển khai và xác minh local

Thêm màn Auth trong Expo Router và các màn Callback, Settings, Forbidden. Dùng mẫu form và token B3.02, bố cục Desktop hai cột với hero tĩnh đã có. Thêm PKCE, adapter Web và SecureStore native, lifecycle refresh, guard theo hydration và phục hồi mật khẩu. Home chỉ cung cấp điểm đến xác thực và đường dẫn cài đặt cho B3.04. Catalog thuộc B3.05. Migration `20261208000400_account_auth.sql` thêm RPC role và rate limit xóa tài khoản. Edge kiểm JWT, mật khẩu và thao tác đúng caller, dùng Supabase Auth xóa hồ sơ theo FK và giữ dữ liệu khung nghiệp vụ.

| Kiểm tra | Kết quả |
|---|---|
| `node tests/integration/auth-local.cjs` | Chromium, Supabase local và Mailpit. Đạt đăng ký, gửi lại sau 60 giây, xác minh, phiên reload/logout, guard, recovery, link sai/đã dùng và thông báo trung tính. Direct HTTP đến handler Deno local đạt xóa đúng tài khoản, từ chối anonymous, sai mật khẩu, chỉ định ID khác và yêu cầu lặp. |
| PostgreSQL local | Transaction rollback xác minh role người dùng, admin và sau thu hồi. Giới hạn xóa tài khoản chấp nhận năm lần và từ chối lần thứ sáu. Hồi quy pgTAP 76/76. |
| Quality gates | Lint và typecheck exit 0, Jest 19/19, Expo Doctor 20/20. Expo export Web/Android/iOS và cổng ảnh production đạt. |
| Hồi quy Web | Playwright giao diện 320/390/768/1280 px đạt. Camera giả lập và CanvasKit xuất PNG/JPG đạt. |
| Cloud và thiết bị | Auth settings trên Cloud trả 200, bật email và yêu cầu xác minh. Chưa gửi email Cloud, chưa áp dụng migration hay deploy. Chưa kiểm timestamp hết hạn thật của link, SMTP công khai, deep link và SecureStore trên Development Build Android/iOS. |

B3.04 `BLOCKED` 6/8, giữ .05 và .06 mở. Bằng chứng iPhone của B3.01/B3.03.EXT không xác nhận luồng Auth. [B3.04](../SDLC/Build/tasks/B3.04-authentication.md) · [TASKS](../SDLC/Build/TASKS.md)

### 08/12/2026 · Quy trình Git và B3.05 Home/Catalog

Áp dụng Git theo task sau nghiệm thu trong AGENTS. B3.01 (3/5), B3.03.EXT (7/9) và B3.04 (6/8) giữ `BLOCKED` cùng các ca còn mở đã đưa vào kế hoạch B3.11. B3.05 dùng Design System và API/RLS đã nghiệm thu, milestone đọc ảnh R2/legacy và phiên/guard Web đã kiểm chứng. Đã đọc sáu HTML Stitch cho S08–S10. Người dùng duyệt chuyển thể S09/S10 sang Desktop bằng lưới responsive và token B3.02. [AGENTS](../AGENTS.md) · [Ma trận tích hợp](../SDLC/Build/tasks/B3.11-integration.md)

Mã chính nằm ở `src/features/catalog/`, `src/stores/studio-session.ts` và các route B3.05. Home và layout dùng component chung. Thư viện lấy dữ liệu published qua TanStack Query, phân trang 24, giới hạn 50, giữ thứ tự theo tên/ID. Frame picker xác minh lại pointer, slot và ảnh trước handoff. Slot geometry, version, nguồn ảnh và byte overlay được giữ trong phiên Zustand theo tài khoản. Layout đổi sau khi có ảnh yêu cầu xác nhận, còn refresh catalog giữ phiên hiện tại. `/studio/ready` là điểm kiểm tra snapshot cho B3.06.

| Kiểm tra | Kết quả |
|---|---|
| `node tests/integration/catalog-local.cjs` | Exit 0. Chromium 320/390/768/1280 px, 6 nhóm, 4 layout, hai trang truy vấn thực, filter chéo, search/empty, guard, R2 thumbnail và overlay, fallback legacy khi giả lập lỗi mạng R2. Archive/restore một fixture local xuất hiện trên cùng bản app sau refresh và snapshot đang chọn giữ nguyên khi offline/ẩn khung. Đo 301 ms từ CTA đến tile đầu tiên với dữ liệu local. |
| DB và ảnh fixture | Đối chiếu lại 12 object CC0 trên R2 staging cho 6 phiên bản, ghi metadata vào PostgreSQL local. pgTAP 76/76 trên stack local sạch `b305-dbcheck`. Lượt đầu chạy trên DB đã nhập 12 manifest thất bại 4 phép đếm của suite R2 vốn giả định DB chưa có manifest. Hồi quy chạy lại trên stack sạch đạt. |
| Quality gates | Lint, TypeScript, Jest 22/22, Expo Doctor 20/20, Expo export Web/Android/iOS và cổng ảnh production đạt. Playwright Landing và camera/export giả lập đạt. |
| Giới hạn | Chưa chạy smoke native trên thiết bị thật và chưa đo catalog ở môi trường production. Cổng thiết bị của B3.01/B3.03.EXT/B3.04 vẫn mở. |

B3.05 `READY_FOR_REVIEW` 5/5 trong phạm vi Web, R2 staging và native bundle. Chưa stage hoặc commit. Khi chuẩn bị commit riêng, tách dependency B3.05 trong `package.json` và lockfile, cùng phần nối Home/provider trong `app/(user)/`, khỏi mã Auth B3.04 đang chờ nghiệm thu. Kiểm tra bản commit độc lập build được trước khi push. Không có thao tác deploy production. [B3.05](../SDLC/Build/tasks/B3.05-home-frame-library.md) · [TASKS](../SDLC/Build/TASKS.md)

### 08/12/2026 · Local Acceptance B3.01

Người dùng nghiệm thu Web Local và các ca đã thử trên iPhone 15 Plus. Báo cáo 14 mục iPhone trước đó là bằng chứng người dùng cho camera, R2, ghép, xuất/lưu và kích thước tệp. Phiên bản iOS và heap điện thoại chưa có số đo. Prototype bổ sung OS/lifecycle, kích thước ảnh nguồn, thời gian render và save cùng heap khả dụng. Chromium 158 cao nhất 1596 ms render trong năm tệp kiểm, heap JS sau lượt là 22,6 MiB. Camera giả lập, thiếu camera, từ chối quyền, lật, ghép và PNG/JPG đều qua hồi quy. Lượt đầu Chrome không ghi tệp khi ổ C hết chỗ. Chuyển TEMP/TMP sang ổ D và chạy lại đạt. Webcam thật, Mobile Web HTTPS, Android và các ca thiết bị chưa có bằng chứng chuyển TEST với trạng thái `DEFERRED`. B3.01 `DONE` 5/5 Local. [Ma trận](spike-report.md)

### 08/12/2026 · Local Acceptance B3.03.EXT

Người dùng chấp nhận bằng chứng R2 staging, CORS, lifecycle 7 ngày, Signed PUT Web, quota, MIME, checksum, cache và ca đọc/lưu đã báo trên iPhone. `node tests/integration/r2-rollback.cjs` kiểm R2 → Supabase Storage legacy local → R2, 12/12 ảnh khớp MIME, số byte và SHA-256 ở mỗi lượt. Postgres local giữ nguyên manifest. Đọc trực tiếp manifest bằng Postgres của container thử nghiệm vì service role qua Data API không có quyền đọc bảng trong cấu hình này. Lượt rollback dùng fixture hiện hữu, không tạo object mới cần dọn. Native PUT, Android thật, cutover và rollback production `DEFERRED`. B3.03.EXT `DONE` 9/9 Local/R2 staging. [Checklist](../SDLC/Build/tasks/B3.03.EXT-cloudflare-r2.md)

### 08/12/2026 · Local Acceptance B3.04

Người dùng chấp nhận Web Auth và mail sandbox. `node tests/integration/auth-expiry-session.cjs` trên stack Supabase local kiểm link xác minh hết hạn theo timestamp của tài khoản tổng hợp, link mới xác minh thành công, refresh token được xoay, logout dọn session và refresh sau logout bị từ chối. Tài khoản thử được xóa cuối test. Jest mock SecureStore kiểm lỗi đọc, dữ liệu chia chunk bị thiếu và xóa dữ liệu. B3.04 `DONE` 8/8 Local. Cấu hình Cloud chỉ kiểm đọc Auth settings HTTP 200, email bật và tự xác minh tắt. API công khai không trả SMTP. Android Gradle prebuild đã tạo project local, assembleDebug dừng do ổ C hết chỗ khi cài NDK 27.1.12297006. APK, iOS Development Build, deep link, SecureStore thiết bị, SMTP/HTTPS và allowlist public đều `DEFERRED`. Không thay đổi config Cloud. [Checklist](../SDLC/Build/tasks/B3.04-authentication.md) · [Kế hoạch TEST/DEPLOY](../SDLC/Build/tasks/B3.11-integration.md)

### 08/12/2026 · Tiếp tục B3.05 sau Local Acceptance

`node tests/integration/catalog-local.cjs` exit 0 với Chromium và Supabase local/R2 staging. Giữ guard, sáu nhóm, bốn bố cục, phân trang, filter/search, fallback legacy cùng version, ảnh R2, archive/restore và snapshot offline. Tile đầu tiên hiển thị sau 383 ms từ CTA trên local. B3.05 vẫn `READY_FOR_REVIEW` 5/5, chưa nằm trong các commit nghiệm thu B3.01/B3.03.EXT/B3.04. [Checklist](../SDLC/Build/tasks/B3.05-home-frame-library.md)

### 08/12/2026 · Local Acceptance B3.05

Người dùng duyệt commit và push riêng B3.05 sau kiểm thử báo cáo. Chuyển `DONE` 5/5 với phạm vi Web Local và R2 staging cùng evidence bundle Android/iOS. Thiết bị thật và đo catalog trước phát hành giữ `DEFERRED`. [TASKS](../SDLC/Build/TASKS.md) · [B3.11](../SDLC/Build/tasks/B3.11-integration.md)

### 08/12/2026 · B3.06 Camera Studio

Camera Studio đọc frame snapshot của B3.05 và chuẩn hóa ảnh tạm theo slot trong Zustand. Chụp tuần tự với deadline đơn điệu 3/5/10, guard camera chưa ready và khóa capture đồng thời. Cancel, blur, background, logout và các kết quả đến muộn có cleanup. Web dùng MediaDevices ở adapter riêng để dừng stream kể cả khi trình duyệt trả camera sau lúc đã hủy. Native dùng Expo CameraView. Khi đủ slot, chuyển sang route bàn giao Review. Đọc HTML của 5 thiết kế Stitch trong checklist.

| Kiểm tra | Kết quả |
|---|---|
| Lint, TypeScript, Jest | ESLint, `tsc --noEmit` và Jest 31/31 đạt bằng Node trực tiếp. Dùng Node vì npm shim TypeScript trên Windows trả lỗi tìm file. Unit bao phủ 2/3/4/6 slot, 3/5/10 giây, hủy, kết quả cũ, ảnh tạm và đổi camera thất bại. |
| `node tests/integration/camera-studio-local.cjs` | Exit 0 với Chromium 158, camera tổng hợp, tài khoản Supabase local và fixture catalog. Kiểm guard, từ chối/thiếu/bận, retry, background, stream trả muộn, nhấn trùng, giữ ảnh đã chụp, Review 2/2 và không ghi dữ liệu ảnh qua mạng. |
| `node tests/integration/prototype-web.cjs` | Exit 0. Prototype B3.01 vẫn qua camera giả lập, từ chối quyền, thiếu camera và xuất PNG/JPG đúng pixel/kích thước. |
| Expo export và ảnh bundle | Xuất Web/Android/iOS và cổng kiểm ảnh production. |

B3.06 `READY_FOR_REVIEW` 5/5 trong phạm vi Local. Kiểm Camera Studio trên webcam/thiết bị thật và Mobile Web HTTPS ghi ở ma trận B3.11. [Checklist B3.06](../SDLC/Build/tasks/B3.06-camera-studio.md) · [B3.11](../SDLC/Build/tasks/B3.11-integration.md)

### 08/12/2026 · Reopen/Fix B3.05 sau phản hồi iPhone

Route gốc trước đây mở Landing minh họa. Các mục trên Landing chỉ đổi active và cuộn nội dung. Expo Go bật `__DEV__` nên các nút thử nghiệm cũng hiện ở đó. `app/index.tsx` nay chuyển theo trạng thái Supabase và giữ luồng reset mật khẩu. Cùng guard trong nhóm `(user)`, Home, thư viện, hướng dẫn và Settings có đường dẫn riêng và chung điều hướng theo pathname. Các công cụ camera, duyệt UI, Landing và refresh session có route development riêng. Luồng chọn khung giữ snapshot theo account và Home có nút tiếp tục phiên đã chọn.

Đọc HTML từ Stitch MCP cho sáu màn hình S08–S10 đã ghi trong task. Giữ các vùng MVP của Stitch, dùng How It Works làm tham chiếu cho Cách chụp. Sửa co giãn chữ và cột điều hướng trong component chung, giữ Safe Area và token. Giữ B3.06 chưa nghiệm thu trong worktree local `.expo/b306-paused`, đã đối chiếu hash tệp trước khi tách khỏi ứng dụng chạy bản sửa. Bằng chứng B3.06 ở mục trên là của lượt trước, trạng thái hiện tại là tạm dừng.

| Kiểm tra | Kết quả |
|---|---|
| `npm run lint`, `npm run typecheck`, `npm test` | Exit 0. Jest 24/24 cho phạm vi đang chạy. |
| `node tests/integration/catalog-local.cjs` | Exit 0. Chromium 158, Supabase local, fixture tổng hợp và R2 staging. Guest/guard, login, từng tab/active, refresh session debug, logout, sáu nhóm, bốn bố cục, R2 thumbnail/overlay, fallback, snapshot và dọn tài khoản thử đều đạt. Kiểm chữ ở 320/390/430/768/1280 px, gồm 430 × 932. Tile đầu tiên hiển thị sau 183 ms từ tab thư viện trong lượt đạt. |
| `npm run test:ui`, `npm run test:web` | Exit 0. Công cụ UI và prototype mở bằng route dev trực tiếp. Camera giả lập, quyền, thiếu camera, PNG/JPG, hai kích thước và pixel đều qua. |
| `npx expo export --platform web` và kiểm ảnh production | Exit 0. Bundle Web không chứa mã các công cụ dev, kiểm ảnh production đạt. |

Lượt kiểm overlay trên cổng 8082 bị CORS vì staging chỉ cho phép origin localhost:8081. Chạy lại đúng origin đã duyệt và đạt. Không sửa thiết lập Cloud. Chưa chạy lại Expo Go bản sửa trên iPhone. Giữ commit cũ `c0e28ea` và trạng thái `READY_FOR_REVIEW` cho bản sửa. [Checklist B3.05](../SDLC/Build/tasks/B3.05-home-frame-library.md)

### 08/12/2026 · Fix B3.05 catalog Local và tích hợp B3.06

Lệnh Expo cũ lấy URL Supabase hosted từ `.env.local`, trong khi dữ liệu kiểm thử nằm trong sandbox Local. Tệp cũng chỉ có biến R2 phía server và thiếu biến public mà Image Service đọc. Lệnh `local:web` và `local:iphone` dùng chung sandbox 56521, seed bổ sung, kiểm MIME/SHA-256 của từng object public R2 rồi ghi metadata bằng RPC hiện có. Xác minh 6 category active, 6 frame published và 12 asset. Một Metro cũ trên IPv6 cổng 8081 từng trả bundle trỏ hosted dù Metro Local lắng nghe IPv4, đã dừng phiên cũ và bổ sung kiểm cổng cho lệnh Local. Giữ dữ liệu và môi trường Cloud.

Nối Home → Layout → Chụp không khung và Home → Thư viện → Dùng khung này vào cùng Camera Studio. Đọc lại Stitch Home Desktop/Mobile và cả năm HTML Camera Permission/Setup/Live. Giữ token B3.02, preview cạnh điều khiển trên Desktop, xếp dọc trên Mobile và hiển thị overlay nếu có. Khi đủ ảnh, chuyển dữ liệu ảnh tạm theo slot đến màn xác nhận bàn giao. B3.07 vẫn là bước xây luồng xem lại/chụp lại. Sửa cảnh báo text rỗng trong Camera Studio từng khiến hộp cảnh báo development che nút làm mới thư viện.

| Kiểm tra | Kết quả |
|---|---|
| `node scripts/start-local.cjs verify` | Exit 0. 12/12 object public R2 khớp MIME và SHA-256, sandbox có 6/6 nhóm/khung, 12 metadata. |
| `node tests/integration/catalog-local.cjs` và pgTAP `catalog.test.sql` | Exit 0. Kiểm login, từng tab, tìm kiếm/lọc, R2 thumbnail/overlay, snapshot offline, archive/restore và legacy fallback. pgTAP RLS 43/43 chạy sau khi test UI đã restore fixture. |
| `node tests/integration/camera-studio-local.cjs` | Exit 0. Chromium camera giả lập chụp đủ 2 ảnh có khung/overlay và 3/4/6 ảnh không khung. Kiểm từ chối/thiếu/bận, retry, background, nhấn trùng, giữ slot, dừng stream và bàn giao. |
| `PHOTOBOOTH_REAL_CAMERA=1` với bài Studio | Exit 0. Webcam thật chụp đủ 2/2 từ thư viện qua Camera Studio, dừng preview tại màn bàn giao. Theo dõi không có request ghi qua mạng trong phiên camera. |
| Lint, TypeScript, Jest và prototype | Exit 0. 33/33 Jest. Prototype vẫn đạt hồi quy camera giả lập và PNG/JPG. |
| Web export, audit ảnh và Expo Go iOS | Web export và audit đạt. Manifest và JS iOS tải được qua Wi‑Fi từ máy phát triển, endpoint sandbox qua LAN phản hồi. Chưa mở bằng Expo Go trên thiết bị thật. |

B3.05 và B3.06 `READY_FOR_REVIEW`. Chờ một lượt kiểm hai luồng trên iPhone 15 Plus. [B3.05](../SDLC/Build/tasks/B3.05-home-frame-library.md) · [B3.06](../SDLC/Build/tasks/B3.06-camera-studio.md) · [Chạy Local](../README.md)

### 09/12/2026 · Khởi động Local cho iPhone

`local:iphone` dừng trước Metro vì Docker Engine Linux chưa chạy. Đã mở Docker Desktop và bổ sung kiểm tra Docker trước khi khởi động Supabase trong `scripts/start-local.cjs`. Kiểm lỗi Engine giả lập cho đúng thông báo và exit 1. Chạy lại lệnh iPhone thật, xác minh Supabase sandbox cổng 56521 qua IP Wi‑Fi, manifest Expo Go và bundle iOS tại cổng 8083. Lint đạt. Vẫn chờ chạy ứng dụng trên iPhone thật.

### 09/12/2026 · Kiểm tra thư xác nhận Local

Mailpit cổng 56524 đã nhận thư xác nhận từ sandbox trước lượt kiểm tra. Chạy Chromium trên `localhost:8081` với tài khoản tổng hợp. Đăng ký nhận thư, gửi lại sau 60 giây nhận thư mới, bấm liên kết trong cùng trình duyệt vào Home và đăng nhập được từ ngữ cảnh trình duyệt mới. Test exit 0 và đã dọn tài khoản tổng hợp. README ghi cách lấy thư trong Mailpit và dùng tài khoản đã xác minh để đăng nhập Expo Go. SMTP bên ngoài và deep link Expo Go chưa được kiểm trong lượt này.

### 09/12/2026 · Local Acceptance B3.06

Người dùng xác nhận “Tôi đã kiểm thử iPhone, đạt” cho Camera Studio trên Expo Go. Chốt B3.06 `DONE` trong phạm vi Local với bằng chứng Web và xác nhận thiết bị trên. Không suy diễn phiên bản iOS hay kết quả riêng từng ca. Cổng B3.07 được mở. [Checklist B3.06](../SDLC/Build/tasks/B3.06-camera-studio.md)

### 09/12/2026 · B3.07 Photo Review

`photo-review.tsx` thay màn xác nhận Camera Studio bằng lưới ảnh và bản xem trước theo snapshot. Đọc HTML hai màn Stitch S12 và giữ thiết kế hai cột trên Desktop, lưới hai ô ngang và bản xem trước bên dưới trên Mobile. Giữ ảnh tạm được dùng trên thiết bị và dùng overlay hiện có của khung. Store gắn đích retake với camera run hiện tại. Decode ảnh thay thế trước khi đổi ô, loại kết quả quá hạn và thu hồi URL ảnh đã thay. Route `/studio/editor` chỉ nhận tập ảnh đủ slot đã xác nhận và có thể quay lại Review.

| Kiểm tra | Kết quả |
|---|---|
| `npm run lint`, `npm run typecheck`, Jest | Exit 0, 34/34 test. Test store kiểm thay đúng ô, ảnh cũ còn nguyên khi lỗi/hủy, dọn kết quả cũ và xác nhận lại. |
| `node tests/integration/camera-studio-local.cjs` | Lượt đầy đủ exit 0. Chromium với camera giả lập, Supabase Local và R2. Kiểm Review 2/3/4/6, tỉ lệ preview, overlay, xem lớn, giữ ảnh khi hủy retake hoặc đổi layout, lỗi decode, thay đúng ô, thu hồi URL cũ, guard bàn giao và không upload ảnh. Lượt trước timeout ở màn Review 4 ảnh, lượt chạy lại đầy đủ đạt. |
| `npm run test:ui` | Exit 0. Component dùng chung và các trạng thái dev đi qua hồi quy ở bốn kích thước. |
| `expo export --platform web`, `expo export --platform ios` | Exit 0 và audit ảnh production đạt cho cả hai output. iOS ở mức bundle. |

B3.07 `READY_FOR_REVIEW` 4/4. Bằng chứng iPhone của lượt này thuộc B3.06. Chờ người dùng thử B3.07 trên Expo Go. Giữ B3.06 trong working tree vì cùng phụ thuộc vào bản sửa tích hợp B3.05 đang chờ nghiệm thu riêng. [Checklist B3.07](../SDLC/Build/tasks/B3.07-photo-review.md)

### 09/12/2026 · Kiểm lại trước push và cổng B3.08

Chạy lại lint, TypeScript, Jest 34/34, hai bài tích hợp catalog/Camera Studio–Photo Review và prototype renderer trên Web Local. Tất cả exit 0. Kiểm bundle iOS mới nhất qua Metro LAN cổng 8083 từ máy phát triển, có Photo Review. iPhone thật còn chờ kết quả hoặc phê duyệt chuyển ca sang TEST. `origin/master` trùng HEAD, đã kiểm TypeScript trên bản tách B3.05 trong worktree riêng để chuẩn bị commit theo task. B3.08 `BLOCKED` theo cổng nghiệm thu B3.07 và thứ tự push người dùng yêu cầu. [TASKS](../SDLC/Build/TASKS.md)

### 09/12/2026 · Nghiệm thu B3.07 và push B3.05–B3.07

Người dùng xác nhận B3.07 đã kiểm thử thành công và yêu cầu tiếp tục. Chốt B3.07 Local và nhận bản sửa B3.05 theo Web Local cùng luồng Camera Studio/Review đã được xác nhận. Ghi riêng các ca thiết bị còn thiếu. Kiểm TypeScript và rà bí mật mỗi commit tách riêng tại worktree. Push fast-forward `749a9b3` B3.05, `1730aa5` B3.06 và `10d0974` B3.07. Xác minh remote master tại `10d0974`.

### 09/12/2026 · B3.08 Photo Editor

Đọc Stitch Mobile S13 và áp dụng bố cục responsive đã được người dùng duyệt. Editor thay điểm bàn giao B3.07, lưu bộ lọc/lật từng ô trong phiên, giữ ảnh gốc khi đổi khung, quay lại Review hoặc reload bản preview. Tái sử dụng crop, clip, lọc và encode Skia của prototype. Scene preview 25% và scene export đủ kích thước dùng cùng pipeline. Đọc ảnh gốc tuần tự, hủy job cũ và dispose Skia data, image, filter, paint và surface. Camera route nhường preview/timer khi mất focus, sau khi lượt đầu phát hiện timeout khi chạy nhiều phiên trên một stack.

| Kiểm tra | Kết quả |
|---|---|
| Lint, TypeScript, Jest | Exit 0, 35/35. Unit kiểm giữ ảnh gốc khi sửa, chặn khung lệch layout và xóa hiệu ứng đúng ô đã chụp lại. |
| `node tests/integration/studio-renderer-pixels.cjs` | Exit 0 bằng CanvasKit. Pixel cover/clip, năm preset, lật, nền opaque, alpha overlay, EXIF 6, parity preview/PNG, PNG/JPG 800/1600 × 2400, overlay lỗi và hủy. |
| `node tests/integration/camera-studio-local.cjs` | Exit 0 trên Chromium camera giả lập sau khi khóa camera theo focus. Kiểm login → Camera → Review → Editor, bộ lọc/lật, chọn khung phù hợp, lỗi lấy overlay R2/legacy, giữ ảnh và hiệu ứng khi điều hướng, không upload. Regresion phiên 2/3/4/6. |
| `npm run test:web`, Web/iOS export và audit ảnh | Exit 0. Prototype tải WASM, render PNG/JPG đúng kích thước, kiểm quyền/thiếu camera. Export iOS ở mức bundle. |

`READY_FOR_REVIEW` 4/4. Expo Go trên cổng 8083 trả manifest và bundle có Editor qua IP Wi‑Fi từ máy phát triển. Chờ kiểm Editor trên iPhone thật. Màn lưu/xuất cho người dùng thuộc B3.09. [Checklist B3.08](../SDLC/Build/tasks/B3.08-photo-editor.md)

### 09/12/2026 · Nghiệm thu Local B3.08

Người dùng xác nhận kiểm thử B3.08 trên iPhone thành công và yêu cầu tiếp tục. Chốt `DONE` Local với bằng chứng Web, CanvasKit và xác nhận thiết bị. Phiên bản iOS và kết quả chi tiết từng ca chưa được báo riêng.

### 09/12/2026 · B3.09 Xuất PNG/JPG và lưu ảnh

Push B3.08 `9322ce7 feat(B3.08): add photo editor and shared Skia renderer` theo fast-forward và xác minh trên origin/master. Đọc Stitch S12 Mobile/Desktop và S13 Mobile. Người dùng duyệt dùng bố cục Editor cho S14. Từ Editor mở route có guard, giữ nguyên snapshot của phiên và kết xuất offscreen từ ảnh gốc. Preview dùng geometry của B3.08, HQ dùng kích thước chuẩn, tùy chọn 50% được chọn rõ trước khi tạo tệp. Web bắt đầu tải ở lần nhấn riêng để giữ user gesture, có thể mở Blob trong tab khác. Native cấp quyền ghi tối thiểu, chỉ báo lưu thành công sau khi Media Library trả kết quả và dọn tệp cache.

| Kiểm tra | Kết quả |
|---|---|
| Playwright `node tests/integration/camera-studio-local.cjs` | Exit 0. Chromium với camera giả lập tải đủ PNG/JPG 1600 × 2400 cho 2/6 ảnh và 800 × 2400 cho 3/4 ảnh. Đọc tên, byte, MIME, kích thước và kiểm không có EXIF hay metadata chữ ở PNG trong fixture. Bốn ảnh khoảng 231–232 ms PNG, 142–155 ms JPG trong hai lượt trên máy phát triển. |
| Vòng đời Web | Đạt thử lỗi tạo Blob giả lập rồi retry, nhấn trùng, JPG 800 × 1200 offline, thu hồi Blob, giữ phiên, mở Blob khi giả lập trình duyệt thiếu thuộc tính tải và chặn route chưa đủ ảnh. Không có request tải ảnh lên mạng trong phiên. |
| CanvasKit, lint, typecheck, Jest và prototype | Exit 0. CanvasKit đạt parity và kiểm kích thước nhỏ. Jest 40/40, gồm tên tệp, cảnh báo nguồn nhỏ, quyền iOS add-only, điều kiện Android, cleanup khi lỗi và hủy trước khi ghi. Prototype giữ tải PNG/JPG như trước. |
| Expo export Web/iOS/Android và audit ảnh | Đạt bundle và audit. Manifest/bundle iOS Expo Go qua Wi‑Fi có route Export. Đây là bằng chứng mức bundle, chưa xác nhận file trong Photos/Gallery. |

B3.09 `READY_FOR_REVIEW` 4/5. Còn lưu PNG/JPG và đối chiếu tệp trên iPhone, kể cả quyền và thử lại. Android và Safari thật còn ghi trong ma trận B3.11. [Checklist B3.09](../SDLC/Build/tasks/B3.09-export-download.md)

### 09/12/2026 · Sửa bộ nạp Studio renderer trên Expo Go

Người dùng gặp `Requiring unknown module "1616"` khi `studio-renderer.ts` được nạp qua `asyncRequireModule` trên iPhone. Bundle dev ban đầu có màn Editor nhưng renderer chưa được đăng ký trong cùng bundle. Tách loader Native/Web để Editor và S14 dùng chung. Native đưa renderer và Skia vào bundle chính, Web vẫn đợi CanvasKit rồi mới nạp renderer. Giữ bộ encode và adapter lưu hiện tại. Khởi động lại Metro cổng 8083 với `--clear`.

`studio-native-bundle.cjs` exit 0. Tải manifest qua Wi‑Fi và kiểm dependency ID của renderer, module Skia và adapter dùng chung trong bundle dev iOS với lazy bundling bật. Web Local đi lại từ Camera qua Editor tới tải PNG/JPG đầy đủ, exit 0. Lint, TypeScript, Jest 40/40, kiểm pixel CanvasKit, export và audit ảnh Web/iOS đều đạt. B3.09 `READY_FOR_REVIEW` 4/5. Còn mở lại Expo Go và xác nhận lưu PNG/JPG trên máy thật.

### 19/12/2026 · Khôi phục môi trường Local để kiểm B3.09

Docker chạy Linux. Supabase báo lỗi bind cổng 56522 vì Windows dành riêng dải TCP 56436–56535. Dừng riêng sandbox với backup để giữ dữ liệu rồi chuyển cổng Local sang 57320–57324 trong cấu hình đã được Git ignore. API dùng 57321, Mailpit dùng 57324, Metro Web và Expo Go dùng 8081 và 8083. `scripts/start-local.cjs` dùng cổng từ cấu hình sandbox và kiểm địa chỉ loopback trước khi dùng quyền local. Bài Playwright tiếp tục xác minh địa chỉ loopback trước khi tạo tài khoản thử.

Lint, TypeScript, Jest 40/40 và `node --check` trên hai script sửa đều exit 0. Catalog Local đối chiếu checksum thumbnail/overlay R2. Auth qua LAN và Mailpit qua localhost trả HTTP 200. `node tests/integration/studio-native-bundle.cjs http://<IP-LAN>:8083` exit 0, xác nhận dependency của renderer và Skia có trong bundle Expo Go iOS lấy qua LAN. Phép thử bundle chưa chạy Media Library trên iPhone.

`node tests/integration/camera-studio-local.cjs` exit 0 trên Chromium với camera giả lập. Tải PNG/JPG đủ bốn bố cục, đối chiếu kích thước, kiểm JPG thu nhỏ offline, retry, dọn Blob và xác nhận không gửi ảnh qua mạng. Giữ `READY_FOR_REVIEW` 4/5 trong khi chờ bằng chứng lưu vào Photos trên iPhone sau bản sửa.

### 19/12/2026 · B3.04 Bỏ xác nhận email khi đăng ký Local

`local:web` và `local:iphone` dùng Supabase sandbox tự xác nhận tài khoản mới. Launcher đối chiếu cài đặt Auth đang chạy và dừng riêng sandbox có backup trước khi khởi động lại nếu cấu hình còn bật gửi thư xác nhận. Form đăng ký Local nhận phiên từ Supabase và vào Trang đầu. Route xác nhận Local về Login. Tài khoản cũ chưa xác nhận giữ trạng thái hiện có và nhận hướng dẫn tạo tài khoản Local bằng địa chỉ khác. Luồng đặt lại mật khẩu tiếp tục dùng Mailpit. Cấu hình phát hành và Supabase Cloud giữ chế độ xác minh email.

Playwright `node tests/integration/auth-local-signup.cjs` exit 0. Kiểm tạo tài khoản tổng hợp, vào Home, không nhận thư xác nhận, đăng xuất, đăng nhập lại, route xác nhận chuyển về Login và Mailpit nhận thư đặt lại mật khẩu. Dọn tài khoản và thư thử. Kiểm riêng bằng Supabase Auth xác nhận tài khoản cũ chưa xác nhận trả `email_not_confirmed`. Lint, TypeScript, Jest 40/40 và Expo export Web exit 0. Expo Go iOS trả manifest và bundle qua LAN. Chưa thử đăng ký bản này trên iPhone thật.

### 22/12/2026 · B3.06 Hiển thị ảnh đã chụp trong Camera Studio

Chuyển khung ảnh sang bản xem trước riêng bên phải Camera Studio trên Desktop và bên dưới trên màn hẹp. Camera hiển thị hình trực tiếp, bộ đếm và lưới tùy chọn. Bản xem trước dùng chung tọa độ ô và overlay với Photo Review. Mỗi ảnh vừa chụp được hiển thị theo slot, kể cả ảnh cuối trước khi tự chuyển sang Review. Ảnh đã chụp vẫn nằm trong khung khi dừng phiên.

`node tests/integration/camera-studio-local.cjs` exit 0 trên Chromium với camera giả lập. Kiểm vị trí khung trên Desktop và màn hẹp, ca Winter Pine điền đủ bốn ô, dừng/tiếp tục với khung hai ô, luồng không khung và hồi quy Review, Editor, tải ảnh. Lint, TypeScript, Jest 40/40, Expo export Web và `git diff --check` đều đạt. Chưa chạy bản sửa trên thiết bị thật.

### 22/12/2026 · B3.05 Thư viện Krankt Atelier

Theo yêu cầu 240 thiết kế có đủ bố cục 2/3/4/6 ảnh, bộ Atelier dùng 60 chủ đề, mỗi chủ đề có bốn biến thể trang trí. Sáu nhóm có 40 thiết kế mỗi nhóm. Tổng cộng 960 khung, 3.600 ô ảnh và 960 thumbnail. Đã kiểm tra MIME, CORS và SHA-256 khi đọc lại 1.920 PNG trên R2 staging (247.680.156 byte). Metadata của bộ khung nằm trong PostgreSQL Local. Git không chứa ảnh hay bản sao database. Clone mới chỉ có sáu khung seed nếu chưa khôi phục dữ liệu Local.

PostgREST với tài khoản thử đọc 966 khung qua 41 trang. Kiểm tra cả bốn bố cục của từng thiết kế, số ô và key của hai loại tài nguyên. Trên Web Local, Chromium tìm Blush Ribbon, lọc dải 4 ảnh, chụp bằng camera giả lập rồi qua Review, Editor và tạo PNG 800 × 2400 trong bộ nhớ. Chưa thử bộ mới trên iPhone.

Sửa bộ hẹn giờ tìm kiếm đặt lại trang ngay sau khi mở thư viện. Hai bài Playwright phân biệt sáu khung seed với thư viện lớn. `node tests/integration/catalog-local.cjs` đạt trên Chromium, gồm phân trang, kiểm ma trận Atelier, lọc, ẩn và khôi phục khung mẫu, fallback cùng phiên bản và năm kích thước màn hình. Lần đo từ tab đến thẻ đầu tiên là 236 ms trên Local. `node tests/integration/camera-studio-local.cjs` đạt trên workspace tích hợp, gồm tìm khung và đổi khung ngoài trang đầu. Lint, typecheck, Jest 40/40 và Expo export Web đạt. Người dùng yêu cầu commit và push sau báo cáo bộ khung.

### 22/12/2026 · Kiểm duyệt và xác minh trước khi push

Người dùng duyệt toàn bộ thay đổi và yêu cầu push lên `origin/master`. Phạm vi gồm các biên bản B3.03 và B3.07, đăng ký sandbox B3.04, bản xem trước B3.06 và chức năng xuất ảnh B3.09. Lint, typecheck, Jest 40/40, đăng ký Web Local, kiểm pixel CanvasKit, kiểm bundle Expo Go iOS từ Metro 8081 và kiểm tài nguyên bản export Web đều exit 0. B3.09.04 vẫn mở vì mock và bundle chưa chứng minh tệp xuất hiện trong Photos/Gallery trên thiết bị thật. Lượt này chỉ cập nhật Git.

### 22/12/2026 · B3.08 mở rộng · Booth144

Nhánh `feature/photobooth-144-filters`. Đã đọc thiết kế Stitch Camera Desktop/Mobile và Editor Mobile. Giữ kiến trúc Expo 58, thêm bộ chọn và LUT TypeScript tại `src/features/filters`, adapter WebGL2/Canvas 2D, thanh phần trăm và xử lý từng ô qua Skia. Cập nhật store, kiểu chỉnh sửa, Camera, Review, Editor, renderer và các test. Dùng chung dữ liệu màu khi xuất. Không đưa ZIP, .cube, demo hay ảnh cá nhân vào ứng dụng. Không thay đổi dependency, Auth, DB hoặc cấu hình phát hành. [Tài liệu và sơ đồ tệp](PHOTOBOOTH_FILTER_SYSTEM.md).

- Đối chiếu trực tiếp nguồn trong ZIP với catalog, công thức, tên, ID, nhóm, path và 144 bảng Float32. Cả 144 bảng khác nhau, khớp JS và sai lệch tuyệt đối lớn nhất khoảng 0,0000005 so với giá trị .cube làm tròn. 576 mẫu RGBA tại 0/50/80/100% khớp JS từng byte. Lưu digest đối chiếu trong Jest.
- Windows, PowerShell. `npm.cmd run lint`, `npm.cmd run typecheck` và `npm.cmd test` exit 0. Jest 45/45 trên 10 suite.
- `node tests/integration/filters-local.cjs` exit 0. Chrome Playwright, Supabase sandbox Local, camera giả lập 30 FPS. Hai lượt đo WebGL2 trong 2 giây lần lượt 25,4 và 29,9 FPS. Kiểm hai dải màu Seoul Cream 80% và hướng ảnh. WebGL2 lệch tối đa 1/255 mỗi kênh, Canvas 2D trùng mẫu. Kiểm tìm kiếm, ảnh mẫu, mục rỗng, lưu và bỏ yêu thích sau reload, gần đây, thanh kéo, giữ phím, 320/430/768/1280 px, đổi màu khi đếm ngược không mở stream mới, chụp lại, chỉnh từng ô và cả bộ, so sánh, tạo PNG. Kiểm dự phòng khi thiếu WebGL2 và callback video, lỗi lưu tùy chọn và lỗi vẽ trả về Original. Không ghi nhận lỗi console hoặc yêu cầu ghi ra ngoài origin trong khoảng theo dõi chụp đến tạo PNG.
- `node tests/integration/camera-studio-local.cjs` exit 0 khi chạy lại, sau một lượt timeout trong lúc sửa. Kiểm camera giả lập, các bố cục 2/3/4/6, lỗi camera và khung Winter Pine. `node tests/integration/studio-renderer-pixels.cjs` exit 0. CanvasKit kiểm năm lựa chọn cũ, Blueprint 0/50/100%, lật, EXIF, overlay, ô khác nguyên màu, xuất PNG/JPG, hủy và dữ liệu lỗi.
- `node tests/integration/studio-native-bundle.cjs http://localhost:8081` exit 0. `npx.cmd expo export --platform <web|ios|android> --output-dir .expo/booth144-check-<platform> --max-workers 2` và `npm.cmd run check:production-images -- .expo/booth144-check-<platform>` exit 0 từng nền tảng. Đây là kiểm bundle, chưa chạy thiết bị.
- Web Local READY_FOR_REVIEW. Màu trực tiếp trên camera native BLOCKED. CameraView hiện có hỗ trợ lấy ảnh mẫu riêng, chưa hỗ trợ xử lý từng khung hình qua adapter. Cần phê duyệt phương án native trước khi thay đổi kiến trúc. Chưa kiểm webcam thật, iPhone/Android, lưu vào Photos, đổi camera vật lý hay bộ nhớ dài hạn. Chưa có đường in, sticker tùy chỉnh hay QR trong app để kiểm. Chưa nghiệm thu, commit, push hoặc deploy phần mở rộng.

### 23/12/2026 · B3.04 · Đăng nhập đồng thời trên Web và iPhone

Ảnh iPhone cho thấy Login đã mở nhưng client báo lỗi cấu hình. Metro 8083 truyền cổng API sandbox 57321 còn schema chỉ cho HTTP LAN qua 56521. Đã tái hiện bằng Jest trước khi sửa. `scripts/start-local.cjs`, `src/lib/supabase.ts` và `src/schemas/supabase-env.ts` dùng cổng đã xác minh, giữ giới hạn iOS development, LAN và IPv4 riêng. Bổ sung hồi quy trong `tests/unit/backend.test.ts` và hướng dẫn README.

Windows Local, Web 8081 và Expo Go 8083 cùng hoạt động. Lint, typecheck, Jest 46/46, Expo export Web và `studio-native-bundle.cjs` đạt. Chạy luồng `auth-local-signup.cjs` trên Chrome với bước đối chiếu tạm trong bộ nhớ. Đăng ký, vào Home, đăng nhập, đăng xuất và thư khôi phục qua Mailpit đạt. Đọc biến công khai từ bundle iOS, dùng client ứng dụng trên Node mô phỏng Platform iOS và SecureStore đăng nhập cùng tài khoản thử qua API LAN thật, kiểm phiên, đọc khung và đăng xuất đạt. Đã dọn tài khoản và thư thử. Chờ người dùng xác nhận đăng nhập thực tế trên iPhone sau khi tải lại. Không đổi Cloud hoặc production.

### 23–24/12/2026 · B3.08 · Tự trang trí

- Nhánh `feature/photobooth-editor`. Bổ sung `app/(user)/studio/decorate.tsx`, các module `src/features/decoration/`, điểm vào từ Review, picker khung, kho phiên, adapter lưu Web, icon và font. Cập nhật cấu hình Expo, npm lockfile, Spec, TASKS và checklist B3.08. [Hướng dẫn kỹ thuật và ma trận E01–E20](PHOTOBOOTH_EDITOR.md).
- Thêm expo-asset 58.0.21 đọc font và expo-document-picker 58.0.5 đọc ảnh cá nhân. Expo Doctor lần đầu 19/20 do 10 gói cũ. Chạy `npx.cmd expo install --fix --npm` trong SDK 58. Expo 58.1.5, React Native 0.88.2, Router 58.1.2 và Skia 2.14.0. `npx.cmd expo-doctor` 20/20. npm báo 34 cảnh báo phụ thuộc (19 moderate, 15 high). Chưa tự nâng cấp phá vỡ tương thích.
- Windows, Node 22.13.0. Lint, typecheck, Jest exit 0, 11 suite và 53/53 test. `node tests/integration/editor-art.cjs` và `node tests/integration/studio-renderer-pixels.cjs` exit 0. Đã kiểm riêng 240 sticker, 24 kiểu khung, 12 mẫu phối, chữ Việt, hướng EXIF, crop, alpha, màu, tẩy, kết quả giải mã PNG, JPEG và WebP. Đo 4 ô và 30 lớp ghi trong tài liệu editor.
- `node tests/integration/decoration-local.cjs` đã chạy Chrome Playwright, Supabase sandbox, camera giả lập. Đã sửa tràn khay ở 390 px, bổ sung glyph bị thiếu, tăng thời gian chờ Metro nạp renderer lần đầu sau một lượt timeout. Luồng đăng nhập, chụp, Bỏ qua, trang trí, nhập ảnh, chụp lại, thử mẫu, tải tệp và khởi tạo phiên mới đạt. Kiểm DPR 1 và 2, 5 viewport. Lượt DPR 1 kiểm thêm 30 lớp, số listener, kéo cường độ, thêm ngày giờ và đối chiếu PNG trước/sau bật lưới và đổi zoom. Không dùng ảnh khách. Đã xuất tệp riêng 737 × 689 và toàn tờ 1600 × 1600.
- `npx.cmd expo export --platform web --output-dir .expo/editor-web --max-workers 2`, sau đó `npx.cmd expo export --platform all --output-dir .expo/editor-all --max-workers 2` và `npm.cmd run check:production-images` với từng thư mục đều exit 0. Có bundle Web, iOS và Android. Chưa kiểm webcam thật, iPhone, Android, bút cảm ứng, hai ngón, lưu Photos và tải dài hạn. Không có máy in, QR và album trong luồng hiện hành. Tạm giữ trong RAM theo chính sách phiên.
- Sau khi môi trường bị ngắt, phát hiện TASKS và PHOTOBOOTH_EDITOR chỉ chứa byte rỗng. Khôi phục TASKS từ HEAD, áp lại đúng hai dòng bổ sung và viết lại tài liệu editor. Quét toàn bộ tệp thay đổi, không còn tệp nguồn rỗng hoặc chứa NUL. Không sửa tệp prompt của người dùng. Web Local READY_FOR_REVIEW, chờ nghiệm thu. Không commit, push, merge hoặc triển khai.
- 24/12/2026 · Khởi động lại Docker Desktop, xác minh Supabase Local và checksum R2. Chạy lại toàn bộ decoration-local.cjs DPR 1 sau khi bổ sung thao tác kéo ngày và chữ riêng. Exit 0. Mở lần đầu 1.518 ms, mở lại 513 và 500 ms. Hai PNG khác zoom và lưới trùng pixel, tệp sau khi thêm lớp khác bản cũ. Bộ Duo mới không còn lịch sử. Đã dọn tài khoản kiểm thử trong finally.
