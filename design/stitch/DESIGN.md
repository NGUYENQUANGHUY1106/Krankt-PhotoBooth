# Krankt-PhotoBooth · Google Stitch reference

Nguồn hình ảnh và phong cách của B3.02 là dự án **Memento Photobooth UI/UX Design**, ID `3436699672499069556`, và asset **Memento Photobooth - Design System**. Đọc qua Stitch MCP ngày 07/12/2026. [Dự án Stitch](https://stitch.google.com/projects/3436699672499069556)

## Tài nguyên tham chiếu

- [screen-index.json](screen-index.json) ghi lại ID, thiết bị, kích thước, tiêu đề nội dung, biểu tượng và mô tả ảnh từ HTML của 22 màn hình. MCP trả về 22 HTML nhưng không có tệp screenshot riêng trên từng screen. HTML được phân tích như tài liệu thiết kế.
- [source-tokens.json](source-tokens.json) lưu màu, cỡ chữ, khoảng cách, hình dạng và danh mục variant từ manifest Stitch. Manifest có bốn nhóm Button, Card, Chip và Typography.
- `media/` chứa năm ảnh JPEG trích nguyên byte từ Home Desktop/Mobile. Hai ảnh hero tương ứng với hai viewport. Seoul Linen, Rose Diary và Winter Chamomile là hình minh họa cho thẻ khung. Đây là artwork tham chiếu của dự án. Cần xác nhận quyền dùng trước khi phát hành công khai và cung cấp PNG overlay độc lập cho catalog MVP.
- `assets/fonts/` chứa Be Vietnam Pro 400/500/600, Playfair Display 500 và Caveat 500 cùng giấy phép OFL. Material Symbols Outlined là một subset 27 glyph ở FILL 0, GRAD 0, optical size 24, weight 400, kèm Apache 2.0. Tất cả được nạp qua Expo Font từ asset cục bộ. [Google Fonts](https://github.com/google/fonts) · [Material Symbols](https://github.com/google/material-design-icons) · [Expo Font SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/font/)

## Token và cách dùng

| Vai trò | Giá trị |
|---|---|
| Nền giấy kem / bề mặt thẻ | `#FAF6EE` / `#FFFDF9` |
| Nền kem dịu / nền linen | `#F4ECE0` / `#EAE3D5` |
| Chữ chính / chữ phụ | `#263329` / `#5A554C` |
| CTA cranberry / chữ trắng | `#8E2424` / `#FFFFFF` |
| Nền chọn ribbon rose / chữ | `#F5E2DF` / `#5C1414` |
| Forest green / antique gold | `#234B35` / `#C59B48` |
| Border / border mạnh | `#E2D9CB` / `#CBBFA9` |
| Lỗi | `#BA1A1A` |

Màu lấy từ manifest và cấu hình của 22 màn hình. Mục Elevation trong văn bản Stitch còn nhắc bộ màu ivory/sage cũ. Giữ màu bề mặt trong manifest hiện hành và dùng công thức shadow nhẹ của mục này. Viền input dùng màu chữ phụ để nhận diện ranh giới, focus dùng forest green và trạng thái lỗi kèm nội dung lỗi.

- **Typography** dùng Playfair Display cho display desktop 48/56, mobile 32/38, headline 36/44 và 28/34. Be Vietnam Pro dùng cho body 16/24, 14/22, label 14/20, 12/16 và title 18/26, 16/24. Caveat 20/26 dành cho chú thích photostrip.
- **Spacing và shape** dùng 4, 8, 16, 24, 32, 48; radius 8, 12, 16, 20, 24 và pill. Thẻ nổi dùng viền mỏng với shadow `0 4px 16px -2px rgba(52, 60, 54, .06)`. Action cao ít nhất 44 dp.
- **Button** có primary, secondary, tertiary, kèm icon, disabled và loading. IconButton có vùng bấm 44 dp và tên trợ năng.
- **Input** có dạng mặc định và search, cùng trạng thái focus, lỗi, disabled và trợ giúp. PasswordInput có nút hiện/ẩn độc lập.
- **Motion** giữ token 150 ms cho đổi trạng thái, 250 ms khi mở bề mặt và 180 ms khi thoát. Modal và toast dùng opacity, điều hướng nội trang dùng scroll animation. Các chuyển động này tôn trọng tuỳ chọn giảm chuyển động của hệ điều hành.
- **Responsive** dưới 768 dp dùng bố cục một cột và điều hướng đáy. Từ 768 dp chuyển điều hướng lên header và mở hàng thẻ theo chiều ngang. Từ 1024 dp dùng hero hai cột và bố cục studio hai vùng trong bản duyệt. Nội dung giới hạn 1200 dp theo spec, còn viewport desktop trong Stitch là 1280.

Đối chiếu màn hình và các quyết định về phạm vi nằm trong [design audit](../../docs/design-audit.md).
