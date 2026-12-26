# TASKS.md · Krankt-PhotoBooth BUILD

Bảng chính thức của trạng thái và thứ tự triển khai kể từ 08/12/2026. [AGENTS](../../AGENTS.md) quy định thực thi. [Build plan](plan.md) giữ phạm vi và cổng kỹ thuật. Tệp riêng chứa checklist và yêu cầu chi tiết.

**Hiện trạng** gồm 12 task, 65 subtask và 54/65 checkbox có bằng chứng Local. B3.01–B3.08 gồm B3.03.EXT ở `DONE`, B3.09 ở `READY_FOR_REVIEW` và B3.10–B3.11 ở `TODO`.

**Mở rộng B3.08 · Booth144 ngày 22/12/2026** · Web Local `READY_FOR_REVIEW`. Màu trực tiếp trên camera native `BLOCKED` do CameraView chưa cung cấp luồng pixel cho adapter. Giữ nghiệm thu bộ cơ bản và số checkbox ở trên. [Chi tiết và ca còn mở](tasks/B3.08-photo-editor.md#21-mở-rộng-bộ-lọc-ngày-22122026).

**B3.08 · Tự trang trí · READY_FOR_REVIEW (Web Local)** · 23/12/2026. [Ma trận E01–E20](../../docs/PHOTOBOOTH_EDITOR.md) có 19 ca đạt trong phạm vi Local và E19 không áp dụng. Đã xuất bundle Web, iOS, Android. Còn kiểm thử thiết bị thật và nghiệm thu của người dùng. Giữ nguyên trạng thái MVP và Booth144 trước đó.

**B3.04 · Sửa đăng nhập Local 23/12/2026 · READY_FOR_REVIEW**. Web và client mô phỏng iOS dùng chung sandbox với cổng tùy chỉnh. Chờ đăng nhập lại trên iPhone thật. Giữ mốc nghiệm thu gốc.

## Bảng nhiệm vụ

| Task ID | Tên | Đặc tả | Dependencies | Trạng thái | Subtasks | Ghi chú | Điều kiện nghiệm thu |
|---|---|---|---|---|---:|---|---|
| B3.01 | Thiết lập dự án và technical spike | [Tệp task](tasks/B3.01-project-setup.md) | — | DONE | 5/5 | Local Acceptance ngày 08/12/2026. Web Local và iPhone 15 Plus. Ca thiết bị/Web HTTPS chưa chạy chuyển TEST. | Scaffold, Web spike và ma trận camera/render/save đạt phạm vi đã duyệt |
| B3.02 | Nền tảng UI và Design System | [Tệp task](tasks/B3.02-ui-foundation.md) | B3.01.01 scaffold | DONE | 4/4 | Người dùng nghiệm thu ngày 08/12/2026. Phạm vi kiểm chứng gồm Web và bundle JS dev. | Token, component, route và responsive có bằng chứng, quyết định giao diện được duyệt |
| B3.03 | Cơ sở dữ liệu và nền tảng backend | [Tệp task](tasks/B3.03-database-backend.md) | B3.01.01 scaffold | DONE | 6/6 | Người dùng nghiệm thu phạm vi DB & Backend đã kiểm chứng ngày 08/12/2026. | Tái tạo local/test, seed, RLS/Storage negative tests, publish contract, DB types |
| B3.03.EXT | Cloudflare R2 cho tài nguyên ảnh | [Tệp task](tasks/B3.03.EXT-cloudflare-r2.md) | B3.03 backend milestone | DONE | 9/9 | Local Acceptance ngày 08/12/2026. Web, iPhone đã báo và R2 staging, gồm rollback đọc. Native PUT và ca phát hành chuyển TEST/DEPLOY. | R2 là nguồn chính, xác minh chuyển đổi, fixture test-only, rollback và kiểm thử |
| B3.04 | Xác thực, phiên và quyền truy cập | [Tệp task](tasks/B3.04-authentication.md) | B3.02, B3.03 | DONE | 8/8 | Local Acceptance ngày 08/12/2026. Điều chỉnh đăng ký Local để bỏ email xác nhận đã qua kiểm thử Web. Người dùng duyệt push ngày 22/12/2026. Development Build/SMTP/redirect công khai chuyển TEST/DEPLOY. | FR01–02, AT01/02/14, guard, session và xóa tài khoản self-only |
| B3.05 | Trang chủ, bố cục và thư viện khung | [Tệp task](tasks/B3.05-home-frame-library.md) | B3.02, B3.03, B3.03.EXT read, B3.04 session/guard | DONE | 5/5 | Web Local đọc 6 khung seed và 960 khung Atelier thuộc 6 nhóm, đủ 4 bố cục cho mỗi thiết kế. Nghiệm thu Local theo luồng tích hợp. | FR11–17, AT06, đủ sáu nhóm/bốn layout, snapshot published và từng tab mở đúng route |
| B3.06 | Camera Studio và phiên chụp | [Tệp task](tasks/B3.06-camera-studio.md) | B3.01 spike Local, B3.05 catalog Local đã kiểm chứng | DONE | 5/5 | Luồng gốc đã nghiệm thu Local. Bản sửa khung xem trước bên phải và cập nhật từng ô đã đạt Web Local. Người dùng duyệt push ngày 22/12/2026. | FR03–06, AT03–05, chụp có/không khung, quyền, lifecycle và bàn giao slot |
| B3.07 | Xem lại và chụp lại ảnh | [Tệp task](tasks/B3.07-photo-review.md) | B3.06 | DONE | 4/4 | Web qua review 2/3/4/6, chụp lại, giữ ảnh khi lỗi/hủy và guard. Người dùng xác nhận đã kiểm thử thành công. | FR07–08, giữ ảnh khi retake lỗi/hủy, guard thiếu slot |
| B3.08 | Chỉnh ảnh và renderer dùng chung | [Tệp task](tasks/B3.08-photo-editor.md) | B3.01 spike Local, B3.07 | DONE | 4/4 | Editor đạt Web Local và kiểm pixel CanvasKit. Người dùng xác nhận kiểm thử trên iPhone thành công. | FR09–10, AT07, pixel parity, filter/flip local |
| B3.09 | Xuất PNG/JPG và lưu ảnh | [Tệp task](tasks/B3.09-export-download.md) | B3.08 | READY_FOR_REVIEW | 4/5 | Đã duyệt push ngày 22/12/2026. Web đạt cả bốn bố cục, bundle iOS đạt. B3.09.04 còn thiếu kiểm chứng lưu vào Photos/Gallery trên máy thật. | FR18–19, AT08/09/12, kích thước/MIME/lưu và cleanup |
| B3.10 | Quản trị khung và danh mục | [Tệp task](tasks/B3.10-admin-system.md) | B3.02, B3.03, B3.03.EXT, B3.04, B3.05 | TODO | 0/6 | Stitch còn thiếu bản thiết kế Admin. Thao tác ảnh qua backend xác thực. | FR20–22, AT10/11, role server, publish idempotent, app đọc khung mới tại runtime |
| B3.11 | Tích hợp và hồi quy toàn bộ MVP | [Tệp task](tasks/B3.11-integration.md) | B3.03.EXT, B3.04–B3.10 | TODO | 0/4 | Bàn giao B4 sau nghiệm thu | Trace FR01–22, R2/legacy, ma trận thiết bị, privacy, regression và handoff |

## Trạng thái và bằng chứng

| Trạng thái | Khi dùng |
|---|---|
| `TODO` | Task được lên kế hoạch và đang chờ thực hiện. Ghi dependency mở trong bảng. |
| `IN_PROGRESS` | Đã kiểm dependency và bắt đầu thực thi task được giao. |
| `BLOCKED` | Công việc được giao vướng dependency, thiết bị, quyền hoặc quyết định quan trọng. Ghi blocker, bằng chứng và điều kiện gỡ. |
| `READY_FOR_REVIEW` | Bằng chứng đạt cổng kỹ thuật trong phạm vi công bố và task đang chờ người dùng nghiệm thu. |
| `DONE` | Người dùng đã nghiệm thu, mọi tiêu chí bắt buộc có bằng chứng hoặc được điều chỉnh phạm vi có phê duyệt. |

- Cập nhật trạng thái tại đây. Tệp task chỉ tới bảng theo Task ID và giữ checklist nguồn. Số `x/y` là số checkbox đã xác minh chia tổng số subtask. Khi số thay đổi, cập nhật bảng cùng tệp task và tính lại thống kê chung. Số checkbox hoàn tất và trạng thái nghiệm thu được ghi riêng.
- Lưu kết quả theo lượt trong mục Completion Report và [Build log](../../docs/build-log.md). Với blocker, ghi yêu cầu nào thiếu, ảnh hưởng, lý do và hành động gỡ. Các mục `TODO` chỉ chuyển trạng thái khi task được xem xét hoặc thực thi.
- Mốc lịch sử B3.01 và B3.02 được đối chiếu với mã hiện có. B3.02 từng ghi `VERIFIED` trong phạm vi Web/bundle dev, rồi `READY_FOR_REVIEW` khi khởi tạo bảng và `DONE` khi người dùng nghiệm thu. [Build log](../../docs/build-log.md) · [Spike report](../../docs/spike-report.md)

## Chọn task

1. Lệnh chỉ định task hoặc subtask lấy đúng ID và tệp tương ứng. Kiểm tra các bước cần trước cho subtask, quy tắc phụ thuộc của task cha, cổng kỹ thuật và chỉ thực thi phần được yêu cầu.
2. Dependency nêu cả task cần `DONE`. Dependency ghi milestone chỉ cần bằng chứng/cổng của milestone đó. Task `BLOCKED` có thể cung cấp milestone đã kiểm chứng cho task độc lập theo phạm vi được duyệt. B3.01.01 đã có bằng chứng scaffold cho B3.02/B3.03. Cổng **B3.01 spike** áp dụng cho B3.06/B3.08 và cần nghiệm thu bằng chứng thiết bị hoặc phê duyệt giới hạn theo Spec.
3. Với `Task tiếp theo`, nếu có task `READY_FOR_REVIEW`, báo cổng nghiệm thu đang chờ và dừng ở đó. Khi đã qua cổng, tiếp tục task `IN_PROGRESS` hợp lệ nếu có. Nếu cần chọn task, lấy `TODO` hoặc task vừa gỡ `BLOCKED` có đủ phụ thuộc theo thứ tự bảng. Ghi lý do nếu phải bỏ qua task đang bị chặn. Lệnh chỉ định trực tiếp là yêu cầu riêng, luôn phải kiểm các dependency và cổng của chính task đó.
4. Giữ một task thi công chính ở một thời điểm. Sau test, báo cáo và chờ người dùng nghiệm thu tại task hiện tại. Ghi người phê duyệt và ngày trước khi đặt `DONE`.

Các task DONE đã nghiệm thu theo phạm vi Local. Các ca thiết bị còn thiếu được theo dõi tại [B3.11](tasks/B3.11-integration.md).
