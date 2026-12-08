# Thiết lập Cloudflare R2 cho Krankt-PhotoBooth

Áp dụng khi thực thi [B3.03.EXT](../SDLC/Build/tasks/B3.03.EXT-cloudflare-r2.md). Chọn account Cloudflare và Supabase project đúng môi trường. Kiểm tra Billing và phê duyệt trước khi kích hoạt R2. Dùng bucket staging riêng để kiểm chứng trước production.

## Cloudflare Dashboard

1. Vào **R2 Object Storage**. Lấy Account ID hoặc S3 API endpoint hiển thị trong account. Tạo hai bucket ở class **Standard**. Production dùng `krankt-public` và `krankt-private`. Staging dùng tên riêng và quyền riêng để tránh ghi nhầm.
2. Trong **Settings** của bucket private, giữ tắt **Public Development URL** và không gắn custom domain. Trong bucket public, có thể bật Development URL `r2.dev` cho staging. Production gắn domain ví dụ `assets.example.com` thuộc zone Cloudflare đã kiểm soát, kiểm chứng TLS và đặt cache rule chỉ cho asset public versioned. Tắt `r2.dev` ở production. [Public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/)
3. Dùng **Manage R2 API Tokens** để tạo token **Object Read & Write**, giới hạn đúng bucket của môi trường. Không dùng quyền quản trị account cho runtime. Ghi Access Key ID và Secret Access Key vào kho secrets được bảo vệ. Rotate bằng token mới, xác minh canary, rồi thu hồi token cũ. Giữ credential đọc legacy riêng trong Windows/CI tin cậy khi thực sự cần migration. [R2 API tokens](https://developers.cloudflare.com/r2/api/tokens/)
4. Trong **CORS Policy**, dùng exact origin được duyệt cho mỗi môi trường. Thêm `http://localhost:8081` ở staging nếu cần. Public cho `GET`, `HEAD`; private cho `PUT` và `GET`. Cho phép `Content-Type` và `If-None-Match` ở private để gửi header ký. Thêm/chia sẻ response header như `ETag` chỉ khi client thực sự đọc. Kiểm tra preflight từ origin đúng và từ origin ngoài allowlist. Cùng kiểm CORS của Edge Function và cache CDN sau khi chỉnh. [CORS](https://developers.cloudflare.com/r2/buckets/cors/)
5. Sau dry run, thiết lập **Object Lifecycle Rules** chỉ cho prefix `drafts/incoming/` với 7 ngày giữ, tối thiểu dài hơn cửa sổ retry đã công bố. Giữ lifecycle mặc định cho dữ liệu khác. Không đặt rule xóa public hoặc staging đã kiểm duyệt theo prefix rộng. Kiểm age và root ref từ DB trước khi janitor xóa asset staging. [Object lifecycles](https://developers.cloudflare.com/r2/buckets/object-lifecycles/)

Presigned URL sử dụng endpoint S3 API, region `auto`. Dùng URL CDN cho GET công khai. Với Web, preflight hợp lệ không cấp quyền. JWT, chữ ký S3 và ACL server vẫn quyết định quyền. [Presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)

## Biến môi trường

| Nơi đặt | Tên | Giá trị cấu hình |
|---|---|---|
| Expo `.env.local` hoặc môi trường build | `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Cấu hình app hiện tại. |
| Expo, khi resolver R2 được triển khai | `EXPO_PUBLIC_R2_PUBLIC_BASE_URL` | Origin HTTP(S) của bucket public cho môi trường tương ứng. Production dùng HTTPS custom domain. |
| Edge Function secrets | `R2_ENDPOINT` | S3 API endpoint lấy từ Dashboard, ví dụ `https://<account-id>.r2.cloudflarestorage.com`. Dùng một endpoint thực tế, không cần thêm biến Account ID nếu endpoint đã đủ. |
| Edge Function secrets | `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Credential có scope theo môi trường. |
| Cấu hình server/Edge Function secrets | `R2_PUBLIC_BUCKET`, `R2_PRIVATE_BUCKET`, `R2_PUBLIC_BASE_URL` | Hai tên bucket và origin public. |
| Cấu hình server/Edge Function secrets | `R2_ALLOWED_ORIGINS` | Danh sách origin hợp lệ cho Edge, đồng bộ với CORS bucket. |

Tại Supabase Dashboard, chọn project staging, mở **Edge Functions → Secrets** và thêm các khóa ở bảng. Với CLI, chọn rõ project đích rồi dùng `supabase secrets set --project-ref <approved-project-ref> --env-file <protected-file>`. Dùng file UTF-8 nằm ngoài repo, hạn chế quyền truy cập, không truyền secret trực tiếp làm đối số và dọn file tạm khi xong. Với local Functions, dùng file môi trường local được bảo vệ. Giữ service-role/secret Supabase và credential R2 ở server. Không chia sẻ chúng qua chat, log, Git hay cấu hình `EXPO_PUBLIC_`. [Supabase Edge Function secrets](https://supabase.com/docs/guides/functions/secrets)

## Chi phí và kiểm tra trước phát hành

Theo bảng giá Cloudflare được kiểm 08/12/2026, Standard bao gồm 10 GB-tháng, 1 triệu thao tác lớp A và 10 triệu lớp B mỗi tháng. Mức ngoài hạn mức là 0,015 USD/GB-tháng, 4,50 USD/triệu thao tác A và 0,36 USD/triệu thao tác B. R2 công bố miễn phí egress Internet từ R2. Phí có thể đến từ dung lượng mirror/staging, request retry/cache miss/HEAD, DNS/domain và các dịch vụ liên quan. Đọc Usage và Billing trước khi chạy tải lớn và dùng mức cảnh báo nội bộ 80% hạn mức. Kiểm tra giới hạn Supabase Free và mức sử dụng thực tế của account. [Cloudflare R2 Pricing](https://developers.cloudflare.com/r2/pricing/)

Canary dùng ảnh tổng hợp. Xác minh credential staging chỉ thao tác đúng bucket, private direct GET bị từ chối, URL hết hạn bị từ chối, Web CORS đúng origin, public CDN trả đúng cache header, metadata và SHA-256. Đối chiếu tải thumbnail, PNG alpha trên browser và điện thoại tại cổng TEST. Giữ cấu hình, dấu thời gian và kết quả dạng đã che credential, query chữ ký và URL private.
