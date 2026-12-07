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
