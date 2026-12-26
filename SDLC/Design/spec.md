# Krankt-PhotoBooth — System Specification

- SDLC: 02 — DESIGN
- Version: 1.0-draft | 07/12/2026
- Baseline: `intent.md` v1.0 (đọc trực tiếp). Không thay thế phạm vi đã chốt.
- Status: bản thiết kế đề xuất; chưa phê duyệt giao diện Stitch, chưa prototype hoặc kiểm thử. Không phải báo cáo triển khai.
- Mục tiêu: MVP 22/37, Web + Android/iOS, một người phát triển; V2 14/37 và V3 1/37 chưa triển khai. Ưu tiên web công khai nếu đạt quality gate; mobile development build thử nghiệm.

## 1. Scope và actors

Guest: landing, đăng ký, đăng nhập, xác minh email, khôi phục mật khẩu. User: toàn bộ luồng chụp, xem lại, chọn filter, ghép và xuất ảnh local; đăng xuất, xóa tài khoản/dữ liệu. Admin: có quyền user và quản trị khung/danh mục/dashboard trên web. Admin không có quyền mặc định xem ảnh riêng tư. Vai trò chỉ cấp qua quy trình trusted server/DB; mặc định user. Bảo vệ route phía client chỉ phục vụ UX, RLS/Edge Functions là ranh giới bảo mật. Không hỗ trợ chụp guest trong MVP (quyết định thiết kế theo intent). Không thanh toán, quảng cáo, social, chat, remote booth, AI trong đường găng MVP. Tải PNG cá nhân tùy thời gian, nếu không làm thì thuộc V2.

## 2. Functional requirements (MVP)

| FR | ID intent | Yêu cầu | Acceptance criteria |
|---|---|---|---|
| FR01 | 1 | Đăng ký/đăng nhập email, xác minh email, đăng xuất | Email hợp lệ; Supabase Auth quản lý mật khẩu; tài khoản đã xác minh đăng nhập được; lỗi không lộ sự tồn tại tài khoản; đăng xuất xóa session và state cá nhân. Trong sandbox của `local:web` và `local:iphone`, Auth tự xác nhận tài khoản mới khi đăng ký và cấp phiên ngay. |
| FR02 | 3 | Quên mật khẩu | Gửi recovery email, callback kiểm tra hợp lệ, mật khẩu mới, link lỗi/hết hạn báo rõ; giới hạn tần suất |
| FR03 | 5 | Camera trực tiếp | Camera ready rồi mới chụp; xin quyền theo ngữ cảnh; lỗi hoặc không có camera có đường quay lại |
| FR04 | 6 | Đổi camera | Trước/sau nếu có; ẩn/disable nếu không hỗ trợ; khóa đổi khi capture |
| FR05 | 7 | Countdown 3/5/10s | Mặc định 3s, countdown cho từng ảnh; có cancel; không tạo timer trùng |
| FR06 | 8 | Chụp liên tiếp | Đúng số slot theo layout; tuần tự await camera; không ảnh trùng do double tap; giữ ảnh đã chụp nếu lỗi có thể retry |
| FR07 | 9 | Chụp lại | Chọn slot bất kỳ, chỉ thay ảnh khi capture thành công; hủy giữ nguyên ảnh cũ |
| FR08 | 10 | Preview | Hiện từng ảnh và composition; nếu thiếu slot không export; không làm mất ảnh khi back trong phiên |
| FR09 | 11 | Filter | Original, Warm, Cool, Mono, Vintage và 144 màu Booth144 (12 nhóm). Cường độ 0–100%, theo ô hoặc cả bộ. Giữ ảnh gốc, preview và export cùng tham số, lọc trước khi vẽ khung. Xem trực tiếp trên camera, tìm kiếm, yêu thích, gần đây và so sánh trước/sau. |
| FR10 | 13 | Lật ngang | Toggle từng ảnh, không lật chữ/khung; tránh mirror hai lần; preview = export |
| FR11 | 18 | Khung Hàn Quốc | >= 1 mẫu published sử dụng được |
| FR12 | 19 | Khung Vintage | >= 1 mẫu published sử dụng được |
| FR13 | 20 | Khung Minimalist | >= 1 mẫu published sử dụng được |
| FR14 | 21 | Khung Polaroid | >= 1 mẫu published sử dụng được |
| FR15 | 22 | Khung lễ hội | >= 1 mẫu published sử dụng được |
| FR16 | 23 | Khung cặp đôi | >= 1 mẫu published sử dụng được |
| FR17 | 25 | Layout 2/3/4/6 | Chụp không khung với bố cục đã chọn hoặc dùng khung published tương thích. Mỗi layout có >= 1 mẫu. Bắt đầu phiên khác khi đã chụp phải xác nhận reset. |
| FR18 | 26 | PNG/JPG | Xuất hai định dạng; extension/MIME đúng; web tải file, mobile lưu ảnh theo quyền; lỗi cho retry |
| FR19 | 27 | Chất lượng cao | Render từ ảnh gốc, target cạnh dài 2400px khi nguồn đủ; không crop méo; báo nếu chất lượng nguồn thấp |
| FR20 | 31 | Dashboard Admin | Hiện số danh mục/khung/draft/published, không thống kê hành vi người dùng V2 |
| FR21 | 33 | Quản lý khung | Tạo/sửa/preview/publish/unpublish/archived; validate schema và assets; không lộ draft |
| FR22 | 35 | Quản lý danh mục | Tạo/sửa/ẩn/sắp xếp; không xóa danh mục còn khung hoạt động; đảm bảo catalog không hiện category ẩn |

Yêu cầu hỗ trợ: auth callback, route guard, confirm rời phiên, xử lý offline, loading/empty/error state, account deletion qua trusted endpoint với xác thực gần đây và xác nhận. Không cho phép quyền camera bị từ chối gây crash. Không upload ảnh chụp mặc định. Các hành vi xóa cần xác nhận; quản lý tài nguyên tạm chỉ xóa dữ liệu thuộc phiên. Có privacy notice giải thích camera và ảnh local.

## 3. UI/UX và screen map

Stitch tham khảo: https://stitch.google.com/projects/3436699672499069556 . Không truy cập được nội dung dự án trong phiên thiết kế này; danh sách màn hình và tokens dưới đây là thiết kế đề xuất, không tuyên bố đã review. Cần đối chiếu ảnh/export Stitch trước BUILD UI. Ngôn ngữ mặc định đề xuất: tiếng Việt, chuẩn bị chuỗi dịch nếu cần tiếng Anh sau. Không thêm chức năng V2 chỉ vì có trong mockup.

| Screen | Route (URL, route group không nằm trong URL) | Actor | Nội dung/trạng thái |
|---|---|---|---|
| S01 Điểm vào | `/` | all | Kiểm tra phiên. Guest đến Login, user đến Home, phiên khôi phục đến đặt lại mật khẩu. Landing minh họa được giữ trong khu vực dev. |
| S02 Login | `/login` | guest | Email/password, lỗi, link đăng ký/quên mật khẩu |
| S03 Register | `/register` | guest | Email, password/confirm, consent, validation |
| S04 Verify | `/verify-email` | guest | Hướng dẫn và thời gian chờ gửi lại ở môi trường yêu cầu xác minh email. Sandbox Local chuyển route này về Login. |
| S05 Forgot | `/forgot-password` | guest | Email, thông báo chung |
| S06 Reset | `/reset-password` | recovery session | Password mới, invalid/expired link |
| S07 Auth callback | `/auth/callback` | all | Xử lý callback, trạng thái loading/lỗi, redirect theo type |
| S08 Home | `/home` | user | CTA chụp, nhóm khung, account menu/logout |
| S09 Layout | `/studio/layout` | user | 2/3/4/6, preview, Chụp không khung hoặc Tiếp tục chọn khung |
| S10 Frame | `/studio/frames` | user | Lọc category/layout, skeleton, empty, retry. Dùng khung chọn bố cục tương thích và mở Camera Studio. |
| S11 Camera | `/studio/camera` | user | Permission, camera trực tiếp, countdown 3/5/10 giây, tiến độ, đổi camera, cancel. Bản xem trước khung tách khỏi camera và cập nhật theo từng ô đã chụp. Đặt bên phải trên Desktop, bên dưới ở màn hình hẹp. |
| S12 Review | `/studio/review` | user | Slot preview, retake từng ảnh, confirm |
| S13 Editor | `/studio/editor` | user | Filter, flip từng ảnh, frame tương thích, preview |
| S14 Export | `/studio/export` | user | PNG/JPG, kích thước, render/loading, retry, download, new session |
| S15 Settings | `/settings` | user | Quyền riêng tư, đăng xuất, xóa tài khoản; profile editor V2 |
| Hướng dẫn chụp | `/guide` | user | Hướng dẫn bố cục, khung và chuẩn bị quyền camera. Dùng điều hướng chung của Home, thư viện và Cài đặt. |

Luồng chụp nhanh đi từ Home → Layout → Chụp không khung → Camera Studio. Luồng với khung đi từ Home → Thư viện → Dùng khung này → Camera Studio, với layout lấy từ khung đã xác minh. Sau khi chọn layout, người dùng cũng có thể chọn một khung tương thích. Catalog trống hoặc mất kết nối vẫn có đường về Layout để chụp không khung. Khi đủ ảnh, bàn giao layout, snapshot khung nếu có và ảnh tạm theo thứ tự slot cho Photo Review.
| S16 Admin Dashboard | `/admin` | admin/web | Tổng khung, trạng thái, danh mục |
| S17 Admin Frames | `/admin/frames` | admin/web | Search/filter/status/list, add/edit |
| S18 Admin Frame Form | `/admin/frames/new`, `/admin/frames/[id]` | admin/web | Asset upload, layout, slot config/preview, save/publish |
| S19 Admin Categories | `/admin/categories` | admin/web | CRUD/ẩn danh mục, thứ tự |
| S20 Not found / denied | `+not-found`, `/forbidden` | all | Back, redirect an toàn |

Design tokens (đề xuất, chưa chốt visual theo Stitch): background #F8F5F0; surface #FFFFFF; text #49444E; dusty pink #DFBEC8; sage #B9C8B6; lavender #C9C1DD; primary dark #65485B (text trắng); border #DAD3D0; error #A33340. Accent pastel không dùng làm text nhỏ trên nền sáng. Font hệ thống hoặc font hỗ trợ tiếng Việt có license. Spacing 4/8/12/16/24/32, radius 12/20, target touch >=44 logical px, focus visible, keyboard navigation, accessible labels, reduced motion. Kiểm tra contrast WCAG AA; countdown có số rõ, âm thanh nếu có phải optional. Web desktop max content 1200px, editor hai vùng preview/controls; mobile stack một cột, safe area; không kéo giãn camera preview. Breakpoint đề xuất 768/1024px. Admin web responsive bảng/card. Trạng thái loading, disabled, empty, error, success, permission denial cho từng luồng.

V2 screens (chỉ roadmap): Google auth, profile, advanced editor (brightness/contrast, sticker/text/bg/date), frame creator, gallery/history, QR sharing, admin users/stickers/filters/analytics. V3: AI background removal, nghiên cứu frame reconstruction riêng.

## 4. Flows và camera state machine

Main: landing → login/register/verify → home → layout → frame → camera permission → ready → countdown → capture (lặp) → review → retake nếu cần → editor → export → download → new session/home.

Camera state: idle → permission_pending → ready → countdown → capturing → ready (slot tiếp) hoặc review. Error từ bất kỳ state có thể retry/quay lại; cancel/route blur/app background làm hủy timer, đánh dấu runId invalid, release camera, không xử lý completion cũ. Chỉ một capture in-flight. Countdown dựa deadline monotonic, không dựa đơn thuần số lần interval; pause/cancel khi background. Retake dùng targetSlotId, giữ ảnh cũ đến khi ảnh mới thành công. Khi quay lại màn hình camera, phải mount lại và chờ ready; không mount hai camera. Web HTTPS/localhost, desktop không giả định camera sau. Expo camera URI web và native khác nhau; normalize adapter, không giả định file URI giống nhau.

State Zustand session (RAM): sessionId, layoutId, frameVersion snapshot, countdownSeconds, cameraFacing, status, activeSlot, photos[{slotId, localRef, width,height, orientation, filterId, flipX}], runId, exportRef, errorCode. Timer/camera handles không persist. Không ghi raw ảnh/base64/token vào persisted state hoặc logs. Không bắt buộc resume sau reload; hiển thị cảnh báo khi rời phiên/đổi layout; session mất khi reload là giới hạn MVP. Khi reset/logout/delete account dọn file/URL do app tạo. Browser revoke object URLs; native xóa file tạm theo lifecycle, best effort (không xóa ảnh đã tải về thư viện).

## 5. System architecture

Expo React Native + TypeScript + Expo Router + StyleSheet. Zustand local capture/editor, TanStack Query cho catalog/admin server cache, Zod parse config/input. Supabase JS SDK dùng Data API và Auth. React Native Skia (CanvasKit Web) render, xem cổng spike trước khi cân nhắc fallback. `expo-image-manipulator` xử lý transform, `expo-image` hiển thị, `expo-camera` chụp, `expo-media-library` lưu native, Blob tải Web. Dùng Jest, Playwright, Maestro và GitHub Actions. Vercel web personal/noncommercial và EAS mobile. Chọn SDK stable tương thích và pin lockfile tại BUILD. Dùng Development Build cho kiểm thử deep link thực tế, native OAuth V2 hoặc module ngoài Expo Go. Supabase Auth callback allowlist chính xác, scheme đề xuất `kranktphotobooth://auth/callback`. Web callback dùng origin đã duyệt và kiểm recovery state. Session adapter theo nền tảng, native secure storage kiểm kích thước và lifecycle, Web hạn chế XSS/CSP. Giữ token và callback URL ngoài log. SMTP riêng trước public email signup.

**Thay đổi kiến trúc 08/12/2026.** Supabase giữ Auth, PostgreSQL/RLS, Data API và Edge Functions. Cloudflare R2 Standard là nguồn lưu trữ chính thức cho ảnh động, gồm khung, sticker, background, thumbnail, banner, avatar và ảnh bộ sưu tập online theo phiên bản đã duyệt. Custom domain Cloudflare phục vụ asset public sau phê duyệt. Supabase Storage trong B3.03 phục vụ đọc legacy khi chuyển đổi. Zustand, TanStack Query, Zod, `expo-image`, Skia và luồng camera/export local giữ contract hiện hành. [Thiết kế và audit lưu trữ](../../docs/storage-architecture.md)

## 6. ERD và data model

```mermaid
erDiagram
  AUTH_USERS ||--o| PROFILES : owns
  AUTH_USERS ||--o| ADMIN_MEMBERSHIPS : may_have
  LAYOUTS ||--o{ FRAMES : supports
  CATEGORIES ||--o{ FRAMES : classifies
  FRAMES ||--o{ FRAME_VERSIONS : versions
  FRAME_VERSIONS ||--|{ FRAME_SLOTS : contains
  FRAME_VERSIONS ||--o{ FRAME_VERSION_ASSETS : has_R2_manifest
  FRAMES ||--o| FRAME_VERSIONS : published_pointer
```

MVP: không tạo photo_sessions/photos/gallery tables để lưu dữ liệu chụp local. `auth.users` do Supabase quản lý. Không lưu mật khẩu vào public schema.

| Table | Fields (type / constraints) |
|---|---|
| profiles | id uuid PK FK auth.users ON DELETE CASCADE; created_at timestamptz default now; tối thiểu metadata, display_name V2 |
| admin_memberships (private schema) | user_id uuid PK FK auth.users ON DELETE CASCADE; created_at; không exposed, trusted DB admin quản lý |
| layouts | id text PK; photo_count smallint CHECK IN(2,3,4,6); aspect_w/h positive int; enabled bool; seed 4 layout cố định |
| categories | id uuid PK; slug text UNIQUE; name text not null; sort_order int >=0; is_active bool; created_at,updated_at |
| frames | id uuid PK; category_id FK restrict; layout_id FK restrict; name text; slug text UNIQUE; status draft/published/archived; published_version_id nullable FK; created_by uuid FK auth.users ON DELETE SET NULL; timestamps; status published yêu cầu pointer không null |
| frame_versions | id uuid PK; frame_id FK restrict; version_no int positive UNIQUE(frame_id,version_no); width,height positive ints; background_color text hex; `overlay_path` và `thumbnail_path` phục vụ Supabase legacy, `thumbnail_path` bắt buộc với legacy; `license_source` text not null; timestamps; immutable sau publish |
| frame_slots | id uuid PK; frame_version_id FK; slot_index int >=0 UNIQUE(frame_version_id,slot_index); x,y,w,h numeric normalized [0,1]; w,h >0; x+w<=1,y+h<=1; slot order chính xác; MVP chỉ hình chữ nhật |
| frame_version_assets (B3.03.EXT) | FK frame_version_id, kind thumbnail/overlay, object key bất biến, MIME, file_size, width/height, SHA-256, created_at. Manifest ghi bằng RPC tin cậy. Một lần publish dùng manifest đầy đủ và thumbnail bắt buộc. |
| frame_upload_intents, frame_r2_publish_attempts, frame_publish_requests (private, B3.03.EXT) | Intent giữ actor/target, TTL và quota. Lần publish đang chạy giữ trạng thái và lease. Ledger hiện có chỉ giữ kết quả đã commit và bổ sung provider. Credential, binary, Base64 và presigned URL nằm ngoài metadata nghiệp vụ. |

Published pointer phải thuộc đúng frame (composite FK hoặc validation transaction); publish kiểm tra category/layout active, đủ N slot đúng index 0..N-1, không overlap ở MVP, asset hợp lệ, version đúng kích thước/layout, không có draft path. Chỉ publish qua trusted transaction/RPC. Sửa published frame tạo version mới; session snapshot giữ version cũ; archive không xóa assets đã được phiên chụp tải; cleanup assets cũ theo retention đã kiểm tra references. Để không mất tính nhất quán, thay layout/category làm ảnh hưởng published phải validate cùng transaction hoặc tạo frame mới. Index: frames(category_id,layout_id,status), categories(is_active,sort_order), frame_versions(frame_id,version_no), frame_slots(frame_version_id,slot_index); timestamps UTC. Catalog query chỉ select metadata published và category/layout active, không lộ draft versions. Seed >=1 mẫu mỗi category (6) và đủ 4 layout; số lượng mẫu tăng sau; chỉ sử dụng tài nguyên có license rõ ràng.

V2 đề xuất mở rộng riêng: photo_sessions(id,user_id,frame_version_id,created_at), gallery_items(id,session_id,user_id,storage_path,mime,width,height,created_at), share_links(id,gallery_item_id,token_hash,expires_at,revoked_at), user_frames(id,owner_id,config,storage_path), stickers, filters, analytics_events (không chứa ảnh). Chỉ tạo migrations khi V2 được duyệt; ownership FK/consistency và RLS thiết kế khi đó. V3 thêm ai_jobs với input/output private và retention ngắn khi được đồng ý.

## 7. Data access / RLS / Storage

- Bật RLS trên mọi bảng exposed. Guest vào Authentication. Authenticated chỉ đọc active layouts/categories và published frames/current versions/slots, admin đọc drafts. Profile own select, role do server kiểm cùng private membership. Layout seed read-only từ app. Publish dùng RPC service-only. Giữ published pointer/status và version immutable khỏi ghi trực tiếp của client. Privileged RPC xác minh role với `search_path` cố định và cấp quyền execute tối thiểu.
- R2 tách `krankt-private` và `krankt-public`. Edge xác minh Supabase JWT, kiểm role/ownership, cấp object key và URL PUT/GET ngắn hạn. R2 private tắt public access. Bucket public chỉ chứa tài nguyên đã duyệt và URL có thể tiếp tục dùng sau unpublish. `frame-drafts`/`frame-public` giữ policy B3.03 trong giai đoạn legacy. Validate byte, MIME, decode và dimensions. Overlay PNG ≤ 5 MiB, thumbnail PNG/JPEG/WebP ≤ 500 KiB, kích thước tối đa 4096 px. Chặn SVG/HTML và executable.
- Publish R2 chuẩn bị và xác minh asset, ghi public theo key version/hash với điều kiện không ghi đè, rồi commit manifest và pointer trong một transaction PostgreSQL. Retry cùng request UUID và dùng lease, kiểm references trước cleanup. V2 QR kiểm token hash + expiry/revoke ở server, ảnh riêng ở private. Xóa tài khoản yêu cầu recent auth, explicit confirmation và dọn owned data thuộc phiên bản đã duyệt. Ảnh camera V1 giữ local. [Migration và rollback](../../docs/storage-migration-plan.md)
- PostgreSQL giữ object key, checksum, MIME, byte size, dimensions và metadata nghiệp vụ. Byte ảnh, Base64 và signed URL hết hạn được xử lý ngoài DB. Web/Mobile dùng Image Service từ catalog metadata ở runtime. Dùng thumbnail cho danh sách, lazy loading, cache theo key bất biến và prefetch giới hạn. Asset private qua quyền ngắn hạn và cache theo chính sách riêng tư.
- Admin tạo, sửa, publish, gỡ và dọn khung bằng backend xác thực. Publish/ẩn làm mới catalog. Tạo khung và version mới cập nhật qua API trên Web và Mobile đang cài, không yêu cầu rebuild/redeploy. Chỉ xóa object đã qua kiểm tra references và retention. Ảnh camera tạm luôn giữ local trong luồng tự động.
- Khung dùng trong production tải qua dịch vụ ảnh R2. Thư mục source, `assets/`, `public/` và fixtures không phục vụ khung nghiệp vụ cho production. Giữ fixture tối thiểu theo test đã có. Trước phát hành, xác minh bundle không chứa fixture, checksum/URL public/metadata khớp và đường đọc cũ còn dùng được đến khi cutover được duyệt.

## 8. API specification (logical contracts)

Không tự dựng REST server trùng Supabase Data API. Dùng SDK/Auth methods theo version ở BUILD. HTTP/SDK errors map về `{code,message,retryable}`; không leak SQL/secret. Validate inputs client/server. Pagination catalog pageSize 24 (max 50) và sort deterministic; search theo name/slug, category/layout filter. Edge Functions gọi bằng authenticated token; kiểm tra quyền server, rate limit cho auth/delete/upload/publish. Idempotency key cho publish/delete.

| Operation | Implementation | Input -> Output | Access |
|---|---|---|---|
| signUp/signIn/signOut | Auth SDK | email,password -> user/session hoặc verify state | guest/user |
| resendVerification/resetPasswordForEmail | Auth SDK | email,allowlisted redirect -> neutral result | guest |
| callback/updatePassword | Auth SDK | SDK callback/recovery session,newPassword -> result | valid flow |
| getCatalog | Data API SELECT | layoutId,categoryId,search,page -> frame summaries | user/admin |
| getFrame | Data API SELECT + Image Service | frameId -> current version + slots + manifest hoặc legacy refs; resolver tạo URL public | user/admin |
| listAdminFrames/categories | Data API | filters/page -> items | admin |
| saveCategory | Data API/RPC | name,slug,order,active -> category | admin |
| saveFrameDraft | trusted RPC | frame info/version/slots -> ids | admin |
| requestDraftUpload | Edge Function | versionId,kind,expectedBytes,contentType -> uploadId, signed PUT, headers, expiresAt | admin |
| finalizeDraftUpload | Edge Function | uploadId -> metadata server xác minh | admin |
| previewDraft | Edge Function | uploadId -> signed GET, expiresAt | admin |
| publishFrame | Edge Function + RPC | frameId,versionId,idempotencyKey -> published pointer | admin |
| archiveFrame | trusted RPC | frameId -> archived | admin |
| adminSummary | scoped RPC/query | none -> counts by status/category | admin |
| deleteAccount | Edge Function | explicit confirmation + recent auth -> result | self |
| capture/render/download | local adapter | session config -> image ref/bytes | user |

Error codes: AUTH_REQUIRED, AUTH_INVALID, FORBIDDEN, VALIDATION_ERROR, NOT_FOUND, NETWORK_ERROR, CAMERA_DENIED, CAMERA_UNAVAILABLE, CAPTURE_FAILED, FRAME_ASSET_FAILED, EXPORT_FAILED, STORAGE_QUOTA, RATE_LIMITED, ACCOUNT_DELETE_FAILED. 401 unauthenticated/403 forbidden/404 missing/409 conflict/429 limit/5xx generic retry where safe.

## 9. Rendering spec

Layout output proposal (W×H): 2 photos 1200×1800 (2 vertical); 3 photos 800×2400 (strip); 4 photos 800×2400 (strip); 6 photos 1600×2400 (2 columns ×3). 2-photo HQ target 1600×2400 (use aspect 2:3; choose 1600×2400 canonical for all exports, 1200×1800 only lower-size fallback). Canvas dimensions for each frame version match layout ratio; canonical final dimensions use 1600×2400 for 2/6 and 800×2400 for 3/4. Normalized slots geometry allows preview and output same coordinates. Example 4 slot config (x=.08,w=.84,h=.205,y=.04/.265/.49/.715); footer below final slot. Admin must review overlay alpha holes alignment with slots. Seed slot geometry for other layouts, validate boundaries and spacing.

Pipeline: decode original -> normalize orientation/EXIF and mirror semantics -> scale cover by slot, center crop (no stretch), clip -> apply filter and flip within slot -> draw on opaque base -> draw overlay PNG above photos -> encode PNG/JPEG (JPEG quality proposed 0.92) -> check dimensions/type and download. Use original pixel buffer not screen screenshot; preview downscaled, same geometry/filter parameters. Front camera preview mirror may differ from captured data; adapter normalize once, explicit flip toggle, verify per platform. Strip unnecessary metadata; no EXIF location in final output. Low resolution: warn, allow export without claiming improved quality; lower-size fallback if memory constrained, display actual output dimensions. PNG alpha optional future; MVP output opaque. Local file names `krankt-photobooth-YYYYMMDD-HHmmss.<ext>`. Web Blob download (mobile browser may open save/share UI, give fallback); native save via installed SDK-compatible media library API with minimum permissions. Skia web CanvasKit loading and CORS-safe asset fetching; verify Skia offscreen render/encode, fallback HTML Canvas only if necessary. Memory: max 6 originals, thumbnails for preview, render sequentially, release buffers/object URLs. No uploading originals for render.

BUILD spike (blocking camera/editor implementation): camera permission and capture on desktop browser + Android + iOS when available; render test pattern with 6 slots, filter, flip, overlay; export PNG/JPG; verify pixel geometry and preview parity; test local save/download; document peak memory and failures. If Skia unsupported, isolate renderer adapter and use approved fallback, update spec/intent if scope changes. Not yet performed.

## 10. Project structure (proposed)

```
krankt-photobooth/
  intent.md
  spec.md
  docs/              # later build plan, evals, ADRs, release docs
  app/               # Expo Router routes only, thin screens
    _layout.tsx
    index.tsx
    (auth)/          # login, register, verify-email, forgot/reset
    auth/callback.tsx
    (user)/          # home, settings, studio/{layout,frames,camera,review,editor,export}
    admin/           # index, frames/index,new,[id],categories
    +not-found.tsx
  src/
    features/{auth,studio,catalog,editor,export,admin}/
    components/      # shared UI
    theme/           # tokens
    stores/          # Zustand session
    lib/             # supabase, query client, config, errors
    adapters/        # camera, renderer, media-save, session storage (.web/.native)
    schemas/         # Zod contracts
    types/           # generated DB types + domain types
  assets/            # icons, licensed seed frames/demo
  supabase/
    migrations/
    functions/{publish-frame,delete-account}/
    seed.sql
  tests/{unit,integration,e2e}/
  .github/workflows/
  .env.example
  package.json
  README.md
```

Một dự án Expo. Client nhận `EXPO_PUBLIC_SUPABASE_URL`, publishable key và origin R2 public khi Image Service cần. RLS bắt buộc. Credential server qua Edge Function secrets, môi trường local/test/prod tách riêng. Giữ migration đã apply và sinh types từ schema khi bổ sung. Production migration qua phê duyệt. Route trong đặc tả là logical. Admin desktop Web kiểm role và platform.

## 11. Nonfunctional requirements and acceptance gates

| ID | Requirement / target (proposed, measure at TEST) |
|---|---|
| NFR01 | Local-first privacy; no network upload of captures during standard MVP flow; verify network traffic; clear temp data on exit/logout best effort |
| NFR02 | HTTPS, RLS negative tests (anon/user/admin, direct API), secret scan, dependency audit; no known critical/high exploitable issue at public launch |
| NFR03 | Capture stable on supported camera; no double capture, no stale timer; fallback for permission denied/unsupported device |
| NFR04 | Target initial catalog usable <=3s on representative network, export <=5s on reference device for 4 photos; measure/report, optimize or document deviation; not guarantees |
| NFR05 | Responsive desktop/mobile, keyboard focus, semantic labels, contrast AA, touch targets; no horizontal overflow in core screens |
| NFR06 | Recoverable network/camera/export errors preserve session where possible; catalog requires connectivity, cached frame can finish local session if network lost |
| NFR07 | TypeScript strict, lint, unit + integration + E2E, platform adapter boundaries; lockfile reproducible |
| NFR08 | Cost guard: quotas, no automatic paid service, small public assets; monitoring without photos/tokens/PII logs |
| NFR09 | Account verification/reset/deletion and privacy notice; SMTP configured before public launch; no unvalidated redirect |

Acceptance test plan (B4 expands into evals): AT01 auth signup/verify/login/logout + invalid data; AT02 recovery valid/expired and deep link; AT03 permission denial/no camera/flip; AT04 each 2/3/4/6 layout and 3/5/10 countdown; AT05 cancel/background/rapid taps/retake failure; AT06 six categories and filter compatibility; AT07 pixel tests for cover/orientation/filter/flip/overlay; AT08 PNG/JPG actual dimensions, MIME, mobile save and browser download; AT09 privacy network/no upload, temp cleanup; AT10 admin draft/publish/archive/category restrictions; AT11 direct REST/storage user denied writes and draft read, role escalation blocked; AT12 low memory/export retry/network outage; AT13 accessibility/responsive; AT14 deletion and auth redirect restrictions. Jest for state/geometry, integration local/test Supabase RLS, Playwright browser mocked camera plus manual real camera, Maestro mobile dev build plus manual permissions/real camera. CI lint/typecheck/unit/web build; integration/E2E where environment supports. Report untested iOS/device matrix; no claim pass without evidence. Deployment gate: core acceptance tests pass on declared platforms, no privacy/security critical issue, public SMTP and HTTPS, reviewed migrations and rollback notes. B5 may release web alone while mobile remains test build.

AT06/10/11 mở rộng ở B4 với fixture R2, URL hết hạn, private deny, user thường, file lỗi, retry, DB fail, orphan cleanup, CORS/cache, PNG alpha, thumbnail và kiểm bundle. Chạy Web, Android/iOS thật và giữ hồi quy camera/export local. B5 yêu cầu R2 custom domain/TLS đã duyệt, role/quota/CORS đã kiểm, dry-run migration và rollback staging, checksum canary và smoke trước khi chuyển đọc/ghi Cloud. [Ma trận B3.03.EXT](../Build/tasks/B3.03.EXT-cloudflare-r2.md)

## 12. Traceability and future releases

V1 maps all 22 source IDs: 1,3,5,6,7,8,9,10,11,13,18,19,20,21,22,23,25,26,27,31,33,35 (FR01..FR22). V2 2,4,12,14,15,16,17,24,28,29,30,32,34,36; V3 37. V2: Google OAuth/native dev build, advanced editor, custom frame/PNG, gallery/history/QR, admin enhancements. V3: background removal (Python/FastAPI/rembg) plus separate optional person removal/inpainting research; model license/consent/quota/retention and offline spike. Never block standard capture on AI.

## 13. Design sign-off checklist and decisions

- [x] Baseline scope, requirements, flow, actors, proposed screen map.
- [x] Logical data model, API contracts, local rendering design, RLS/storage, acceptance targets.
- [x] Project structure and platform boundaries.
- [ ] Compare actual Stitch screens/assets with spec; user approve visual tokens and interaction details.
- [ ] Confirm proposed layout geometry, filter presets, local-only session behavior and account flow; user approve spec.
- [ ] At BUILD: spike camera/renderer/save, SDK compatibility, auth callback on dev build, SMTP; record findings and adjust spec before bulk implementation.

Design decisions delegated: Vietnamese default, no guest capture, 20 logical MVP screens, palette/spacing, filter presets, dimensions/slot geometry, versioned frames, private draft/public approved storage, minimum metadata DB, local-only session. They are proposals, not prior user-confirmed UI details. No implementation, test, deployment, or direct Stitch review performed. Do not mark DESIGN final until user signs off or explicitly accepts open UI review items; do not move V2/V3 into MVP without intent change. AI agent reads intent/spec first, reports assumptions and gaps, no destructive operations without permission, no weakening RLS or secrets in client.

## 14. Technical references checked / to consult at BUILD

- Expo Camera: https://docs.expo.dev/versions/latest/sdk/camera/ (native vs web capture URI)
- Expo Media Library: https://docs.expo.dev/versions/latest/sdk/media-library/ (API depends on SDK; current docs Asset.create; do not assume legacy saveToLibraryAsync)
- Supabase Expo: https://supabase.com/docs/guides/getting-started/quickstarts/expo-react-native
- Supabase native deep links: https://supabase.com/docs/guides/auth/native-mobile-deep-linking
- Supabase Storage RLS: https://supabase.com/docs/guides/storage/security/access-control
- React Native Skia: https://shopify.github.io/react-native-skia/

## 15. Tự trang trí sau chụp · phạm vi bổ sung 23/12/2026

Yêu cầu trực tiếp của chủ dự án mở rộng S12–S14 theo 16 phần trong Photo Booth Editor. Phạm vi gồm bố cục linh hoạt, sticker đặt thủ công, trang trí chữ và nét vẽ, hiệu ứng, mẫu phối và xuất ảnh cá nhân. Các phần khác của V2/V3 giữ nguyên phạm vi đã duyệt. [Tài liệu editor và E01–E20](../../docs/PHOTOBOOTH_EDITOR.md).

- Người dùng đã xác thực có thể chọn Tự trang trí sau khi đủ ảnh hoặc Bỏ qua để tiếp tục với editor cơ bản. Chụp lại giữ các ảnh còn lại. Ảnh gốc theo slot chụp, mỗi lần đặt có ID, crop và màu riêng. Lớp gắn ảnh đi theo bản đặt, lớp giấy giữ vị trí tương đối. Đổi bố cục, áp mẫu cần bước xem thử và hỗ trợ hoàn tác.
- Dựng toàn bộ trên thiết bị bằng Skia/CanvasKit từ cùng tài liệu. Tài nguyên trực tuyến của Admin tiếp tục qua R2 và Image Service. Công cụ vector tích hợp tự tạo path, viền và nền trên thiết bị. Ảnh cá nhân, lịch sử và bản tạm giữ trong RAM của phiên. Không ghi nội dung vào nhật ký, không tự upload. Chấm dứt phiên dọn dữ liệu tạm, giữ tệp đã lưu.
- Bản hoàn tất dùng đúng tệp đã tạo. Cho xuất theo khổ thiết kế hoặc từng ô riêng, PNG hoặc JPEG 95%, thêm WebP trên Web khi bộ mã hóa hỗ trợ. Không đưa lưới, thước và điều khiển vào file. Hệ thống chưa có thanh toán, in, QR, album hay chia sẻ. Không tạo luồng giả cho các tích hợp đó.
