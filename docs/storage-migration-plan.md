# Kế hoạch chuyển ảnh khung sang Cloudflare R2

Phạm vi thiết kế B3.03.EXT. Hai migration B3.03 đã áp dụng lên Cloud theo thông tin người dùng. Giữ nguyên byte, tên và thứ tự của `20261208000100_catalog.sql` và `20261208000200_frame_storage_publish.sql`. Từng thao tác Cloud cần được phê duyệt trước khi thực hiện.

## Chuẩn bị

1. Lưu bằng chứng migration history và backup schema/catalog theo quy trình vận hành. Kiểm kê chỉ đọc các version, status, pointer, paths và object đang có ở `frame-public`/`frame-drafts`, đối chiếu license và tham chiếu cũ. Kiểm tra ảnh Cloud thật, vì seed local và 12 PNG fixture có thể chưa tồn tại trên Cloud. Đánh dấu asset thiếu, draft và asset quyết định chưa xong. Chỉ copy file public đã được xác minh đủ quyền.
2. Tạo staging bằng dữ liệu tổng hợp. Chạy lại migration cũ và test hiện hành. Khi thực thi EXT, tạo migration append-only với timestamp lớn hơn `20261208000200`. Thêm `frame_version_assets`, `private.frame_upload_intents`, `private.frame_r2_publish_attempts` và cột provider cho `private.frame_publish_requests`. Giữ ledger cũ chỉ chứa request đã commit để duy trì hành vi replay. Thêm grants/RLS và RPC R2 riêng. Giữ các bảng hiện có và RPC legacy, cho phép `thumbnail_path` nullable cho version R2-only. Fixture legacy vẫn seed được. Kiểm phiên bản R2-only chỉ publish với manifest đầy đủ qua RPC mới và sinh lại types từ migration đã chạy. [Thiết kế schema](storage-architecture.md)
3. Kiểm upgrade trên database staging đã áp dụng hai migration B3.03 và có published pointer thật. Sau đó kiểm dựng mới local từ toàn bộ migration, role matrix và API legacy. Đo khóa khi thay schema. Chụp baseline row counts, published version UUID, slot geometry, MIME, kích thước, SHA-256 và URL legacy hoạt động. Khi có migration mới đã apply vào test/Cloud, mọi sửa đổi tiếp theo tiếp tục theo cơ chế migration bổ sung.

## Copy, đối chiếu và chuyển đọc

| Bước | Hành động sau khi được phép | Điều kiện qua |
|---|---|---|
| Dual read | Resolver dùng R2 theo version khi manifest đã xác minh. Dùng Supabase cho legacy chưa có manifest, migration đang chạy, hoặc fallback khi asset legacy sẵn có và tương đương byte. Các asset của một snapshot cùng một manifest hoặc cùng legacy để tránh trộn phiên bản. | Catalog, URL legacy, RLS và cache keys theo version còn hoạt động. |
| Fixture | Đọc 12 PNG CC0 từ repo và upload bằng tool server hoặc adapter staging. Tính SHA-256, map UUID và kind, giữ kích thước 800/1600 × 2400 của overlay. Kiểm alpha, bytes và dimensions của thumbnail. | 6 category, 4 layout, 12/12 object đúng, hash đối chiếu lại qua GET public. |
| Cloud legacy | Dry-run xuất bản kê version/key/hash/bucket đã rút gọn, sau đó copy theo batch nhỏ với khóa theo version và conditional write. Giữ bytes gốc và kiểm license. Ghi đầy đủ manifest mirror trong một transaction khi cả cặp đã xác minh. Không đổi pointer/geometry/version cũ. | Số asset match, zero mismatch ở batch chuyển, không tạo thêm object khi chạy lại, không copy draft sang public. |
| Canary | Bật ưu tiên R2 cho version đã đối chiếu theo cấu hình release, quan sát tỷ lệ fallback, 404, checksum, CORS, cache và chi phí. Bật luồng ghi R2 mới chỉ sau khi CI và staging pass, Cloud rollout được phê duyệt. | B4 đạt ma trận, B5 có bằng chứng canary, ngưỡng rollback và người phụ trách. |
| Hoàn tất | Giữ bucket và quyền đọc legacy trong cửa sổ rollback. Trước khi đề nghị ngừng legacy, kiểm cả version lịch sử, có thể resume phiên và policy/refs; theo dõi fallback và thống nhất retention. | Không có fallback hay ref cần legacy trong cửa sổ theo dõi đã duyệt. Xóa bucket hoặc thu hồi quyền đọc cần phê duyệt riêng. |

Importer fixture chỉ chạy với Supabase local và R2 Development đã xác nhận. Trước khi ghi manifest cho mỗi version, kiểm cả byte qua S3 và URL public R2 khớp SHA-256 của nguồn test. Chạy lại cùng dữ liệu giữ key bất biến. Cutover dữ liệu nghiệp vụ production dùng inventory nguồn đã được duyệt và xác minh từng asset theo bảng trên. File gốc và metadata cũ giữ đến khi xác minh thành công, hoàn tất rollback window và được phép dọn.

Chọn mốc ban đầu 7 ngày theo dõi canary và 30 ngày giữ fallback kể từ khi switched read trên production. Điều chỉnh trước release theo dữ liệu thực và chính sách retention. Chỉ coi cache/lifecycle config đã xác minh sau khi thực hiện kiểm tra staging/production tương ứng.

## Rollback và sự cố một phần

- Khi chưa có asset R2-only, ngừng cấp URL mới và publish R2, trả resolver về legacy cho các version có manifest mirror. Giữ migration bổ sung, bucket, dữ liệu và audit. Xác nhận pointer cũ và kiểm smoke REST/Storage. Dừng chuyển batch nếu một asset thiếu/hỏng, retry sau khi có checksum đúng.
- Sau khi đã có version R2-only, giữ resolver R2 cho nhóm này và tắt ghi mới nếu có sự cố. Rollback hoàn toàn về app cũ cần policy dữ liệu riêng: dùng version legacy tương thích đã kiểm hoặc tạo version phục hồi với lưu trữ legacy qua thao tác được duyệt. Không sửa sealed version hoặc tự đảo pointer khiến version R2-only biến mất. Nếu R2 mất kết nối và version chưa có bản tương đương, trả trạng thái lỗi có retry và giữ snapshot.
- Khi copy/PUT xong nhưng DB lỗi, tra request UUID, đối chiếu manifest và quyền caller rồi retry cùng key. Khi cleanup, khóa lease, đảm bảo version chưa commit, khóa hoặc claim trước khi xóa, kiểm key không được manifest hay lần thử khác tham chiếu. Tôn trọng thời gian thao tác còn hiệu lực trước khi thu dọn. Lập danh sách dự kiến xóa trước khi chạy cleanup. Public cache có thể giữ nội dung sau khi xóa object, xử lý purge theo quy trình được duyệt.
- Mốc rollback ở production lưu trạng thái flags, release, request counts, phiên bản đã chuyển và người phê duyệt. Khi rollout gián đoạn hoặc cần trả schema, ưu tiên rollback bằng cấu hình và migration sửa tiếp có review. Production reset, drop bảng và xóa bucket nằm ngoài kế hoạch lượt này.
