# B3.02 · Đối chiếu Google Stitch và spec

Phân tích ngày 07/12/2026. Stitch MCP trả về **22 màn hình DESIGN**, gồm **5 Desktop và 17 Mobile**. Đã lấy chi tiết và HTML của từng màn hình, đọc phân cấp, class bố cục, icon, trường nhập và hành động. Đã xem 12 ảnh JPEG riêng biệt dùng ở 64 vị trí trong HTML. MCP không cung cấp screenshot riêng từng màn hình. Kích thước gốc, mô tả ảnh và ID tra trong [chỉ mục màn hình](../design/stitch/screen-index.json). [Dự án Stitch](https://stitch.google.com/projects/3436699672499069556)

## Màn hình đã phân tích

| Thiết bị | Màn hình | Bố cục, ảnh và thành phần đáng giữ |
|---|---|---|
| Desktop | 03 Home | Hero hai cột với dải ảnh trên bàn gỗ, nav ngang, ba thẻ Quick Start, lưới Trending Frames, nhóm bộ lọc và footer. |
| Desktop | 09 Live Photobooth Camera | Thanh phiên chụp, panel webcam/timer/filter bên trái, ảnh webcam giữa, ảnh đã chụp bên phải. |
| Desktop | V1 — Authentication — Login | Hai cột, tranh photostrip Giáng sinh cạnh panel form, input email/mật khẩu và CTA cranberry. |
| Desktop | V1 — Capture — Camera Setup | Ba vùng gồm tùy chọn thiết bị/đếm ngược, ảnh webcam và lớp lưới, thẻ khung đã chọn. |
| Desktop | V1 — Capture — Photo Review | Lưới ảnh và action chụp lại từng ô, xem lớn, preview strip ở panel phải, hàng điều hướng dưới. |
| Mobile | 03 Home | Hero ảnh lễ hội, CTA dạng pill, hàng Quick Start, thẻ khung hai cột, khối hướng dẫn và nav đáy. |
| Mobile | 09 Live Photobooth Camera | Preview dọc gần toàn màn hình, đếm ngược, nút shutter lớn, các nút timer/grid/flip/filter và thumbnail. |
| Mobile | 02 Explore Frames | Hero chữ, ô search, chip chủ đề, sort, lưới thẻ ảnh và nav đáy. |
| Mobile | 03 Frame Detail | Strip ba ảnh lớn, metadata, CTA dùng khung, danh sách khung liên quan. |
| Mobile | 07 Photo Editor | Canvas photostrip giữa, thanh action trên, thanh công cụ dưới. Khay sticker là phần V2. |
| Mobile | 12 Login | Form một cột, email, mật khẩu hiện/ẩn và khôi phục. Hai nút đăng nhập xã hội xuất hiện trong bản mẫu. |
| Mobile | V1 — Authentication — Splash | Logo camera cranberry, serif wordmark và hai photostrip minh họa. |
| Mobile | V1 — Authentication — Onboarding | Ba slide ảnh minh họa về chụp, khung và lưu kỷ niệm, điều hướng back/next/skip. |
| Mobile | V1 — Authentication — Register | Form email/mật khẩu/xác nhận, nhãn điều khoản, CTA, liên kết đăng nhập. Trường tên cần quyết định trước B3.04. |
| Mobile | V1 — Authentication — Verify Email | Icon thư, hướng dẫn, gửi lại, sửa email và quay về đăng nhập. |
| Mobile | V1 — Authentication — Forgot Password | Trường email, nội dung hướng dẫn và nút gửi link. |
| Mobile | V1 — Authentication — Reset Password | Hai trường mật khẩu, nút hiện/ẩn, gợi ý chính sách mật khẩu và CTA. |
| Mobile | V1 — Capture — Choose Photo Layout | Lưới hai cột, preview hình học, border/check ở ô chọn và footer Back/Continue. |
| Mobile | V1 — Capture — Select Frame | Tóm tắt layout, search/chip, lưới ảnh khung, trạng thái chọn, CTA tiếp tục. |
| Mobile | V1 — Capture — Camera Permission | Ba trạng thái sẵn sàng, quyền bị từ chối và camera bận, có quay lại hoặc thử lại. |
| Mobile | V1 — Capture — Camera Setup | Preview ảnh, đổi/lật camera, lưới, timer 3/5/10s, thẻ filter và CTA. |
| Mobile | V1 — Capture — Photo Review | Lưới hai cột, bốn ảnh mẫu, nút chụp lại, chụp lại toàn bộ và tiếp tục sửa. |

## Độ phủ 20 nhóm màn hình MVP

| Spec | Bằng chứng hoặc thiết kế còn thiếu |
|---|---|
| S01 Landing | Splash/Onboarding và hero Home cung cấp chất liệu. Thiếu Landing Desktop/Mobile dành riêng guest. B3.02 chuyển hero, ảnh và hướng dẫn thành Landing khách. |
| S02 Login | Có Desktop và Mobile. Email/password đúng hướng. Google là V2, Apple ngoài roadmap. |
| S03 Register | Có Mobile. Thiếu Desktop. Tên hiển thị và quy tắc/consent chờ đối chiếu trong B3.04. |
| S04 Verify | Có Mobile. Thiếu Desktop và trạng thái rate limit rõ ràng. |
| S05 Forgot | Có Mobile. Thiếu Desktop và phản hồi gửi email trung tính trong mockup. |
| S06 Reset | Có Mobile. Thiếu Desktop và biến thể link lỗi/hết hạn. |
| S07 Auth callback | Thiếu trên cả hai kích thước. |
| S08 Home | Có Desktop/Mobile. Các khu vực Recent/My Memories và Profile đầy đủ thuộc V2. |
| S09 Layout | Có Mobile. Thiếu Desktop. Mockup có cả 2×2 và dải 6 ảnh. B3.02 dùng bốn bố cục canonical của spec. |
| S10 Frame | Có Explore, Detail và Select trên Mobile. Thiếu Desktop và các trạng thái dữ liệu đầy đủ. Tiêu chí sáu nhóm khung cần được kiểm chứng ở catalog. |
| S11 Camera | Có setup và live Desktop/Mobile, quyền Mobile. Cần thiết kế trạng thái mất camera trên Desktop và chốt phương án hủy. |
| S12 Review | Có Desktop/Mobile. Cần biến thể thiếu ảnh, lỗi retake và bố cục khác 4 ảnh. |
| S13 Editor | Có Mobile. Thiếu Desktop và đường dẫn lật từng ảnh đủ rõ. V1 chỉ dùng filter cơ bản, lật ảnh và khung tương thích. |
| S14 Export | Stitch chưa có màn riêng. Người dùng duyệt chuyển thể bố cục Editor cho preview, PNG/JPG, kích thước và tải/lưu ở B3.09. |
| S15 Settings | Thiếu. Cần quyền riêng tư, đăng xuất và xóa tài khoản. |
| S16 Admin Dashboard | Thiếu Desktop. |
| S17 Admin Frames | Thiếu Desktop. |
| S18 Admin Frame Form | Thiếu Desktop. |
| S19 Admin Categories | Thiếu Desktop. |
| S20 Not found / denied | Thiếu trong Stitch. B3.02 thêm trang 404 và đường về an toàn. Trạng thái từ chối quyền truy cập thực tế phụ thuộc module phân quyền. |

Có **11 nhóm có tham chiếu trực tiếp, 1 nhóm có tham chiếu một phần và 8 nhóm thiếu bản thiết kế riêng**. Trong các mockup, Google OAuth, profile, album/lịch sử và công cụ chỉnh sáng, sticker, chữ, nền thuộc V2. Apple Sign-In, Favorites, notifications và save draft là chi tiết ngoài MVP đang chốt. Không có màn hình chuyên biệt cho V2 hoặc V3 trong kết quả Stitch. V3 AI xóa nền và tái tạo khung chưa có thiết kế.

## Nền tảng triển khai

Bộ lặp lại gồm button pill, icon button tròn, input/suffix, navigation theo viewport, card ảnh, layout selector, filter tile, photo review và cụm phản hồi. Dùng màu và chữ theo manifest chính thức, Playfair Display + Be Vietnam Pro + Caveat và Material Symbols Outlined. Các token màu đề xuất trong spec §3 mang tính lịch sử. Chọn mẫu ảnh theo viewport desktop/mobile, giữ tiếng Việt và tên sản phẩm trong app. Landing guest lấy hero Home và các thẻ khung tĩnh, gồm CTA xem khung và xem hướng dẫn. Nav đáy có ba điểm điều hướng hiện có.

B3.03.EXT giữ hero tĩnh trên Landing và dùng sơ đồ bố cục cho thẻ minh họa khung của guest. Ảnh thẻ Stitch giữ làm tham chiếu thiết kế và bản duyệt dev. Catalog đã đăng nhập sẽ tải ảnh nghiệp vụ từ R2 theo B3.05.

Bản duyệt UI dev chứa ba khu vực gồm biểu mẫu, bố cục studio và trạng thái. Chúng dùng dữ liệu mẫu cục bộ. Route nghiệp vụ trong bảng độ phủ sẽ nối vào component chung ở task sở hữu tương ứng. Quyết định cần review gồm mẫu bổ sung cho các nhóm thiếu, biến thể Desktop, quyền sử dụng artwork trước khi phát hành và biến thể trang editor/export. [Design system](../design/stitch/DESIGN.md)

## Nhất quán tài liệu

`intent.md` và `spec.md` khớp SHA-256 với bản SDLC. Hai bản `plan.md` cùng nội dung nghiệp vụ và trạng thái, khác đường dẫn tương đối đến tài liệu theo vị trí. B3.01 giữ trạng thái BLOCKED ở cổng kiểm tra camera thật, mirror và lưu PNG/JPG trên Android/iOS. [Spike report B3.01](spike-report.md)
