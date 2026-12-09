# Krankt-PhotoBooth — Implementation Plan

> Bản chính thức về phạm vi BUILD, phân rã công việc và cổng kỹ thuật. Từ 08/12/2026, dùng [AGENTS.md](../../AGENTS.md) cho quy trình thực thi và [TASKS.md](TASKS.md) cho trạng thái hiện hành. Các trạng thái, checklist và ghi chú tiến độ dưới đây lưu bối cảnh bàn giao ngày 07/12/2026.

- SDLC: 03 — BUILD
- Version: 1.0 | 07/12/2026
- Baseline: `intent.md` v1.0, `spec.md` v1.0-draft; người dùng đã xác nhận tiếp tục DESIGN → BUILD trong chat. Không có bằng chứng review Stitch trực tiếp hoặc chạy prototype. Giữ nguyên spec; ghi nhận đối chiếu visual ở B3.02.
- Status: kế hoạch thực thi; tất cả task code chưa được xác nhận hoàn thành. Không phải báo cáo test/deploy.
- Goal: 22 chức năng MVP trên Web + Android/iOS (ghi rõ platform chưa test); 2–3 tuần là mục tiêu tham khảo, không phải cam kết. V2/V3 không triển khai.

## 1. Working agreement

Đọc intent/spec/plan trước mỗi task. Khảo sát repo và git status; không ghi đè source hoặc tài liệu hiện có. Nếu repo trống, tạo Expo project duy nhất (React Native, Expo Router, TypeScript, React Native Web). Chọn SDK stable tương thích Expo Go của thiết bị và thư viện; dùng `expo install` khi phù hợp, pin lockfile, ghi phiên bản đã kiểm tra. Không tạo Express/Prisma hay app web riêng. Supabase là backend, PostgreSQL + SQL migrations + RLS. Không đưa service role, database credentials vào client/Git. Không tự bật dịch vụ trả phí, deploy production, xóa data, push/commit nếu chưa được phép. Không sửa spec ngầm: ghi đề xuất/ADR và xin duyệt nếu thay đổi phạm vi hoặc kiến trúc.

Mỗi task: đọc phần spec liên quan → audit → nêu files/steps → implement minimal diff → chạy checks → báo kết quả thật → review → user cho phép task tiếp theo. Trạng thái: TODO / IN_PROGRESS / BLOCKED / VERIFIED. VERIFIED chỉ khi có bằng chứng kiểm tra các acceptance criteria; thiếu thiết bị ghi BLOCKED hoặc partial, không ghi pass giả. Không đánh dấu DESIGN visual đã review nếu chưa có asset. UI Stitch export HTML/CSS chỉ làm reference, chuyển sang React Native primitives; không copy DOM vào native screens.

## 2. Work breakdown structure

Các dependency và phạm vi trong bảng là nguồn tham chiếu kỹ thuật. Cột trạng thái ghi mốc lịch sử trước khi chuyển sang TASKS.

| Task | Depends | Scope / deliverable | Gate | Status |
|---|---|---|---|---|
| B3.01 Setup & prototype | none | Expo scaffold, strict TS, lint/Jest, scripts, .gitignore, .env.example; platform camera/renderer/save spike; docs/spike-report.md | expo doctor, lint, typecheck, unit, web build; report camera/render/save matrix, blockers; no bulk camera/editor implementation until spike decision | BLOCKED — cần xác minh thiết bị |
| B3.02 UI foundation | 01 scaffold | Compare Stitch exports if available; tokens, Button/Input/Card, layout, feedback/error/permission states; routes/skeletons; accessibility | Web/mobile responsive, no broken routes; design differences documented; approve unresolved visual choices before final screens | VERIFIED — Web responsive và bundle dev, chờ duyệt thiết kế |
| B3.03 Database & backend | 01 scaffold | Supabase local/test; migrations, seed, generated types, client, env validation, RLS/grants/storage/RPC; publish function contract | Repeatable migrations/seed in disposable test DB, RLS negative tests, schema constraints and version invariants | TODO |
| B3.03.EXT Cloudflare R2 | 03 backend milestone | R2 là nguồn chính ảnh động, adapter, Edge signing, runtime delivery, inventory và chuyển ảnh staging | Legacy upgrade, checksum/metadata staging, production bundle không chứa khung test, rollback và review | [TASKS](TASKS.md) |
| B3.04 Authentication | 02,03 | Signup/login/verify/recovery/logout, callback, route guards, privacy/settings, deletion endpoint | FR01/02, AT01/02/14, expired recovery, no enumeration, self-only deletion, session cleanup | Xem TASKS |
| B3.05 Home & catalog | 02,03, 03.EXT read, 04 session/guard | Home, layout picker, frame library, catalog queries/cache and image resolver | FR11–17, AT06; licensed assets, six categories/four layouts, published-only data | Xem TASKS |
| B3.06 Camera studio | 01 spike,05 | Camera adapter, Zustand state machine, permissions, facing, countdown, serial capture/cancel | FR03–06; AT03–05; no duplicate captures/stale timers; background/blur cleanup | TODO |
| B3.07 Review | 06 | Slot preview, target retake, confirm/change layout | FR07/08; old photo preserved on retry/cancel, missing slots prevent export | TODO |
| B3.08 Editor | 01 spike,07 | Geometry/filter/flip/overlay pipeline, original refs, preview parity | FR09/10; AT07 pixel tests; no distorted crop, no double mirror | TODO |
| B3.09 Export | 08 | Offscreen encode PNG/JPEG, actual dimensions, native save/web download, low resolution warning, retry/cleanup | FR18/19; AT08/09/12, no default network upload, validate MIME and dimensions | TODO |
| B3.10 Admin | 02,03,03.EXT,04,05 | Web dashboard, category/frame drafts, Edge/R2 versioned publish/archive, role checks | FR20–22; AT10/11; non-admin direct API forbidden, immutable published version, retry safe | TODO |
| B3.11 Integration | 03.EXT,04–10 | Full route/session integration, Storage failure states, privacy, cleanup, regression and handoff | trace all FR01–22, platform coverage and B4 test backlog | TODO |

B3.02 and B3.03 may progress independently after scaffold. Admin can progress alongside camera once auth/catalog contracts stable. Solo developer should keep one task in progress. Any blocker in spike blocks affected implementation, not unrelated work. Timebox prototype and defer optional PNG upload, AI, advanced filters/editor, gallery, QR, Google OAuth and advanced admin. Do not remove MVP items without approval.

## 3. First task B3.01 — Setup and feasibility spike

**Tiến độ 07/12/2026.** Scaffold Expo SDK 58, kiểm tra tĩnh, Jest, web export và spike Chromium với camera giả lập đã hoàn tất. Đã xuất bundle JS dev cho Android và iOS. Thiếu bằng chứng camera thật, đổi hướng, render và lưu vào thư viện trên thiết bị. B3.01 giữ trạng thái BLOCKED theo cổng xác minh và chờ người dùng review. [Build log](../../docs/build-log.md) · [Spike report](../../docs/spike-report.md).

### B3.01a — Scaffold
- [x] Inventory repository, package manager/Node version, Git and existing code/assets. If not empty, preserve and adapt. If no app, use official Expo create-expo-app template with Router/TS and compatible SDK; scaffold in temp sibling if existing docs prevent initialization, merge only needed files after inspection. No nested duplicate apps.
- [x] Copy/preserve intent.md, spec.md, plan.md at root; add README quickstart and docs/build-log.md.
- [x] Set strict TypeScript, scripts for start/web/lint/typecheck/test, basic Jest smoke test; consistent npm lockfile if new project.
- [x] Establish thin Expo Router screen(s), shared config, `src/adapters`, `src/features`, theme/store/lib folders only as needed. Minimal placeholder for app health; no finished UI claims.
- [x] `.env.example` has EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY placeholders; no real secrets. Avoid requiring credentials for prototype. `.gitignore` local env, artifacts, temp captures; do not ignore env example.
- [x] Run `npx expo-doctor`, `npm run lint`, `npm run typecheck`, `npm test -- --runInBand` (ensure scripts exist), `npx expo export --platform web`; record commands/output/exit codes and fixes. `npx expo start` and `npx expo start --web` for user smoke test; do not leave blocking server command in agent workflow.

### B3.01b — Camera / rendering / save spike
- [x] Install only SDK-compatible `expo-camera`, `@shopify/react-native-skia`, `expo-image-manipulator`, `expo-media-library` and other dependencies actually needed. Check web CanvasKit loading/asset path and native package support using current official docs. `expo-image` preview when needed. Dev build if unsupported in Expo Go; do not force unsupported native modules.
- [ ] Isolated dev-only route or separate prototype entry; exclude from release routing. Request camera permission on action, wait ready, capture one real image when device available; normalize local refs on web/native; handle denial, no hardware, facing switch if supported; cleanup on blur/background. Do not upload capture.
- [x] Generate deterministic test fixtures (not private photos), geometry test: 6 slots, cover crop, orientation/flip, color filter, PNG overlay. Offscreen render 1600×2400 PNG/JPG; validate file bytes, MIME, pixel positions, dimensions. Preview uses same geometry. Also smoke 800×2400 strip; measure memory/time on available platform, note measurements are not production benchmarks.
- [ ] Web Blob download and mobile save via SDK-compatible API with minimum permission, verify actual saved file on device. Release buffers, revoke URLs, clear temp files (not saved gallery files). If Skia web fails, document and propose isolated HTML Canvas adapter fallback per spec. No screenshot-based export or silent quality reduction.
- [x] Write `docs/spike-report.md`: SDK/package versions, platform/device/browser, real vs simulated camera, permission cases, render results/dimensions, save outcomes, performance, known issues, pass/fail/not-run, fallback decision, manual instructions. User tests on actual phone via Expo Go/dev build; mark iOS not-run if unavailable. No requirement for cloud credentials or production service during spike.
- [ ] Gate: proceed to bulk camera/editor only when supported target platform prototype proves capture/render/save (or user explicitly accepts limited platform scope via updated spec). If only automated checks pass, report pending device confirmation.

## 4. Module implementation notes

**B3.02:** derive tokens and 20 screen groups from spec §3. Preserve Vietnamese labels unless user requests another language. Responsive desktop/mobile, safe areas, keyboard/focus, touch targets, contrast. If Stitch assets absent, only implement shared UI and provisional skeletons; document visual review outstanding, do not pretend to reproduce mockups.

**Tiến độ 07/12/2026.** Đã đối chiếu 22 HTML Stitch với 20 nhóm màn hình trong spec. Đã tích hợp token, font và ảnh mẫu, component dùng chung, Landing responsive, 404 và bản duyệt UI dev. Chrome đã qua ở 320/390/768/1280 px, bao gồm bàn phím, hộp thoại, trạng thái UI và hồi quy B3.01. Bundle JavaScript dev Android/iOS đã xuất. Chưa chạy trên điện thoại thật. B3.01 vẫn chờ xác minh phần cứng. Chờ người dùng duyệt B3.02 trước khi chuyển task. [Đối chiếu](../../docs/design-audit.md) · [Design system](../../design/stitch/DESIGN.md).

**B3.03:** implement spec §6–8: auth.users managed; profiles; private admin_memberships; layouts, categories, frames, frame_versions, frame_slots. Constraints, indexes, composite version/frame consistency; published version immutable; validate exact slot counts and normalized geometry; seed six categories and four layouts. Separate private frame-drafts and public approved frame-public buckets; public read URLs not revocable by RLS, avoid private content. Trusted publish copies validated immutable assets, atomically updates metadata, handles safe retry/orphan cleanup. Draft/role/status not writable by untrusted user; least privilege helper/RPC with fixed search_path. Test anon/user/admin direct API and Storage. Admin grant through trusted local/test process, never client. No photo gallery tables in MVP. No migration to production. Record user actions needed for project config/SMTP.

**B3.03.EXT:** cửa sổ triển khai bắt đầu bằng lệnh task của người dùng. Giữ hai migration B3.03 đã có và hỗ trợ đường đọc legacy. Tạo migration bổ sung, metadata/RLS, adapter R2 server và mock, primitive Edge signed URL/quota/validation, CDN resolver và copy fixture có checksum. B3.10 tích hợp luồng publish hoàn chỉnh. [Task](tasks/B3.03.EXT-cloudflare-r2.md) · [Migration và rollback](../../docs/storage-migration-plan.md)

**B3.04:** Supabase Auth email/password, verify email, password recovery and callback allowlist, generic errors, cooldown, logout clears user/query/session state; test web and native deep links with dev build where required. Delete account via trusted endpoint with recent auth + explicit confirm and ownership cleanup, never expose service credentials. Production SMTP required before launch. Google OAuth stays V2.

**B3.05:** query active catalog tại runtime, phân trang, giữ snapshot version và lấy asset R2 qua Image Service. Dùng thumbnail, lazy loading, cache theo key và prefetch giới hạn. Hỗ trợ đọc legacy trong cửa sổ chuyển đổi. Catalog đang chạy nhận khung mới sau refresh/invalidation. Home → Layout → Chụp không khung → Camera hoặc Home → Thư viện → Dùng khung này → Camera. B3.06 nhận layout và snapshot khung tùy chọn.

**B3.06–07:** use state machine idle/permission_pending/ready/countdown/capturing/review; monotonic deadline, runId invalidation, one in-flight capture, await sequentially. Countdown 3/5/10 per photo, exactly N slots (2/3/4/6). Cancel/blur/background release camera/timers; preserve good shots when error; retake targetSlot replaces only successful capture. No persisted photo payloads or base64 logs. Real camera testing separate from mocked tests.

**B3.08–09:** shared renderer contracts; original capture pixels → normalize EXIF/mirror → cover/clip → filter/flip inside slot → opaque base + overlay → encode. Original/Warm/Cool/Mono/Vintage. 2/6 layout HQ 1600×2400; 3/4 HQ 800×2400; lower output fallback disclose size. JPEG proposed 0.92. No EXIF location in export; web Blob/native media save; clear temps and URLs on reset/logout. Do not upload captures by default. Preview/export parity pixel tests. Handle memory and unsupported device.

**B3.10:** Admin Web quản lý danh mục và khung. Tạo, sửa, publish, gỡ và xóa khung qua backend kiểm JWT/role và thao tác R2 từ server. Tạo version mới khi đổi byte. Gỡ khỏi catalog trước, sau đó kiểm references và retention khi dọn object. Thử thêm khung trên bản Web/Mobile hiện hành qua refresh/invalidation, giữ snapshot đang dùng. Kiểm trực tiếp API khi user thiếu quyền và khi thu hồi vai trò.

**B3.11:** error mapping, privacy notice, route guards, focus/keyboard, end-to-end capture with all layouts, verify local/no upload, smoke tests and build. B4 creates full evals + CI; no deployment here.

Storage dependencies across modules. B3.08 prepares the exact versioned overlay from Image Service and retains alpha/bytes for renderer. B3.09 exports from local references and the already resolved overlay. B3.10 checks the caller, stages private R2 upload and commits approved asset manifest after public write. B3.11 exercises R2/legacy resolution, outage, retry, orphan cleanup and camera network privacy.

## 5. Traceability and evidence

FR01–02 → B3.04; FR03–06 → B3.06; FR07–08 → B3.07; FR09–10 → B3.08; FR11–17 → B3.05 + B3.03; FR18–19 → B3.09; FR20–22 → B3.10. AT01–14 and NFR01–09 follow spec §11. Each task log: date, task ID, files changed, acceptance IDs, commands/exit status, actual/manual/not-run checks, risks, pending actions, review status. Keep platform matrix (desktop Chrome, mobile web, Android, iOS; record actual device and OS) and no false passes. Unit tests with Jest, Playwright Web, Maestro native dev build as applicable. Real device, camera, email, deep links and storage permissions require evidence. No secrets, private screenshots or images in logs.

## 6. Suggested schedule and completion criteria

Week 1: foundation, prototype, UI tokens, schema/auth. Week 2: catalog, camera/review/editor/export. Week 3: admin, integration, B4 testing and B5 deployment if gates met. Timebox and revisit based on evidence. B3 done only when implemented MVP requirements have evidence, builds reproducible, unresolved blockers recorded and code reviewed; B4 remains necessary. No automatic production deployment or store publication; protect budget and user photos.

**B4 TEST** giữ PostgreSQL/RLS/legacy và bổ sung upload/download, signed URL hết hạn, private deny, MIME/byte/dimensions, quota, interrupted upload, DB fail, cleanup, CORS/cache, PNG alpha, thumbnail, checksum và bundle secret scan. Ghi kết quả mock, local, staging và thiết bị thật riêng. Hồi quy B3.01 Web và native theo phạm vi được kiểm có bằng chứng.

**B5 DEPLOY** review schema additive và rehearsed rollback, xác minh inventory/checksum, budget, secrets, domain/CDN TLS/CORS và quyền bucket. Chỉ thử canary/production sau phê duyệt. Bảo toàn đọc legacy trong cửa sổ rollback. Smoke test public, private deny, pointer và cả đường Supabase fallback trước khi tăng rollout.

Chạy `npm run check:production-images -- <expo-export-dir>` với output release Web/Android/iOS trước phát hành. Bàn giao bảng ảnh đã đối soát key, checksum, khả năng tải public và manifest PostgreSQL. Dọn file cũ sau khi kiểm toàn vẹn và được duyệt. Fixture kiểm thử giữ ở nguồn test và loại khỏi mọi bundle release.

## 7. References for implementation

- https://docs.expo.dev/get-started/create-a-project/
- https://docs.expo.dev/get-started/start-developing/
- https://docs.expo.dev/develop/development-builds/introduction/
- https://docs.expo.dev/versions/latest/sdk/camera/
- https://docs.expo.dev/versions/latest/sdk/media-library/
- https://shopify.github.io/react-native-skia/
- https://supabase.com/docs/guides/getting-started/quickstarts/expo-react-native
- https://supabase.com/docs/guides/storage/security/access-control

Consult SDK-specific documentation before implementing; links are references, not evidence of actual package compatibility in this repo.
