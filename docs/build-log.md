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
