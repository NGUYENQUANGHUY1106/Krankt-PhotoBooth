# AGENTS.md · Krankt-PhotoBooth

## Dự án và phạm vi

Krankt-PhotoBooth là một ứng dụng Web, Android và iOS để chọn bố cục/khung, chụp, xem lại, chỉnh sửa và lưu ảnh trên thiết bị. V1 gồm 22 chức năng theo Intent. Khi mở ứng dụng, guest vào luồng tài khoản và người dùng đã xác thực vào Home. Admin qua Web quản lý danh mục và khung bằng quyền được xác minh phía server. V2 và V3 cần phê duyệt phạm vi riêng.

## Nguồn tài liệu

| Loại | Nguồn chính và vai trò |
|---|---|
| Phạm vi, mục tiêu | [SDLC/Plan/intent.md](SDLC/Plan/intent.md) |
| Yêu cầu, phân quyền và nghiệm thu | [SDLC/Design/spec.md](SDLC/Design/spec.md) |
| Phân rã công việc và cổng kỹ thuật | [SDLC/Build/plan.md](SDLC/Build/plan.md) |
| Trạng thái, dependencies và thứ tự BUILD | [SDLC/Build/TASKS.md](SDLC/Build/TASKS.md) |
| Chỉ dẫn và checkbox subtask | [SDLC/Build/tasks/](SDLC/Build/tasks/) |
| Bằng chứng theo lượt thực hiện | [docs/build-log.md](docs/build-log.md), [spike B3.01](docs/spike-report.md) |
| Lưu trữ ảnh và chuyển đổi | [Kiến trúc](docs/storage-architecture.md), [Thiết lập R2](docs/cloudflare-r2-setup.md), [Migration và rollback](docs/storage-migration-plan.md) |
| Giao diện | [Stitch](https://stitch.google.com/projects/3436699672499069556), [Design System](design/stitch/DESIGN.md), [Screen ID](design/stitch/screen-index.json), [đối chiếu thiết kế](docs/design-audit.md) |

Đọc tệp này, bảng TASKS, task đích và các nguồn trong Required Context trước khi thực hiện mỗi yêu cầu. Ba bản Intent/Spec/Plan ở root lưu nội dung mốc cũ để tra cứu. Chỉnh tài liệu tại bản chính khi có thay đổi được duyệt. Trạng thái task nằm trong TASKS, checkbox chi tiết nằm trong tệp task, bằng chứng nằm trong build log. Nếu tài liệu mâu thuẫn, ghi rõ điều khoản và tác động, ưu tiên chỉ dẫn hiện tại của người dùng cùng phạm vi đã duyệt, rồi xin quyết định cho phần cần thay đổi.

## Agentic SDLC

1. **PLAN** xác định mục tiêu, phạm vi, phụ thuộc và rủi ro trong Intent.
2. **DESIGN** chốt hành vi, phân quyền, dữ liệu, giao diện và tiêu chí trong Spec.
3. **BUILD** thực hiện đúng task được giao và lưu bằng chứng kỹ thuật.
4. **TEST** mở rộng bộ eval, hồi quy và ma trận nền tảng, thiết bị.
5. **DEPLOY** kiểm tra phê duyệt, migrations, rollback và smoke test trước khi phát hành.
6. **MAINTAIN** theo dõi lỗi, chất lượng, chi phí và đưa yêu cầu mới về PLAN.

Các bước triển khai thực tế do người dùng phê duyệt. Giữ phạm vi hiện hành khi có đề xuất mới và ghi thỏa thuận vào tài liệu chính.

## Technology Stack và kiến trúc

- Một dự án Expo hiện có dùng React Native, TypeScript strict, Expo Router, React Native Web, StyleSheet và token Stitch. SDK hiện khóa tại 58. Tra phiên bản thực tế từ `package.json` và `package-lock.json` trước khi thêm gói. Dùng `expo install` khi phù hợp, giữ npm lockfile. Expo Go phục vụ smoke test phù hợp SDK. Dùng Development Build khi cần xác minh deep link, quyền hoặc native module riêng.
- Dùng Zustand cho phiên chụp/editor trong RAM, TanStack Query cho dữ liệu server và Zod cho input/config. Supabase cung cấp Auth email/mật khẩu, PostgreSQL, RLS, Data API và Edge Functions. Cloudflare R2 Standard lưu ảnh trực tuyến mới, custom domain Cloudflare phục vụ ảnh public sau phê duyệt. Supabase Storage hỗ trợ tài nguyên legacy trong thời gian chuyển đổi. Giữ kiến trúc BaaS và luồng local-first.
- Giữ `expo-camera`, `expo-image`, `expo-image-manipulator`, Skia/CanvasKit, `expo-media-library` và Blob download cho luồng ảnh. Render từ nguồn gốc qua adapter. Mọi fallback renderer cần bằng chứng và quyết định đã duyệt theo Spec.
- Dùng Jest, Playwright và Maestro theo nền tảng. GitHub Actions, Vercel và EAS thuộc các cổng tương ứng trong kế hoạch. Push task đã nghiệm thu theo quy trình Git bên dưới. Dịch vụ trả phí, deploy production và migration remote cần phê duyệt riêng.
- `app/` chứa route mỏng. Nghiệp vụ nằm trong `src/features/`. Tái sử dụng `src/components/` và `src/theme/`. Giữ state tại `src/stores/`, IO tại `src/adapters/`, client/config chung tại `src/lib/`, validation tại `src/schemas/`, kiểu chia sẻ tại `src/types/`. Tạo thư mục khi task có mã sử dụng. Giữ prototype B3.01 dev-only và bản duyệt B3.02 hiện có.
- Chia sẻ màn hình và logic cho Web/Android/iOS. Tách khác biệt platform tại adapter `.web` / `.native` hoặc lớp có sẵn. Dùng React Native primitives cho UI chung. Giữ safe area, responsive, keyboard/focus, reduced motion và tên trợ năng.
- Mỗi task mới nối trực tiếp vào app Expo hiện có qua Expo Router, guard xác thực, state theo phiên và dữ liệu thực. Các màn hình thử nghiệm chỉ mở qua route development riêng. Giao diện người dùng, kể cả khi chạy Expo Go, dùng nhãn sản phẩm và chỉ cung cấp hành động có chức năng đã tích hợp.
- Theo quy ước file, imports và format trong repo. Viết hàm có trách nhiệm rõ, kiểu đầu vào/kết quả chặt, ưu tiên logic có sẵn và thay đổi nhỏ theo task. Xử lý dữ liệu cũ, async completion, retry và đồng thời khi luồng bị ảnh hưởng. Giữ thay đổi ngoài phạm vi và code hiện có của người dùng.

## Tài nguyên ảnh động

- Cloudflare R2 là nguồn lưu trữ chính thức cho khung, sticker, background, thumbnail, banner, avatar và ảnh bộ sưu tập online. R2 công khai chỉ chứa ảnh được duyệt cho public. Ảnh riêng dùng R2 private và quyền đọc ngắn hạn do server cấp. Việc áp dụng cho V2/V3 tuân theo phạm vi tính năng đã duyệt. Supabase Storage chỉ phục vụ đọc legacy trong chuyển đổi.
- PostgreSQL chỉ giữ object key, metadata và dữ liệu nghiệp vụ liên quan. Admin thêm, sửa, publish, gỡ hoặc xóa khung qua backend xác thực và kiểm role. Tạo version/key mới khi đổi byte, làm mới dữ liệu catalog sau publish, giữ snapshot đang dùng. Web và mobile tải qua Image Service với cache theo version/key, thumbnail và lazy loading. Thao tác nội dung của Admin có hiệu lực qua API trên cùng bản app đã phát hành.
- Bundle production chỉ chứa artwork giao diện tĩnh đã được duyệt và tài nguyên framework. Khung nghiệp vụ và dữ liệu kiểm thử nằm ngoài graph import production, `public/` và gói phát hành. Giữ bộ fixture nhỏ phục vụ test tự động. Chạy `npm run check:production-images -- <expo-export-dir>` cho Web/Android/iOS trước phát hành. Migration ảnh phải đối chiếu checksum, URL tải, metadata/refs rồi mới đề nghị dọn bản cũ sau khi được duyệt. Ảnh camera tạm giữ trên thiết bị.

## Google Stitch MCP

Project ID `3436699672499069556`. Mỗi task UI tra Screen ID, gọi MCP ở chế độ đọc và xem chi tiết bố cục, ảnh, HTML/export khi có. Đối chiếu Desktop/Mobile và ghi nguồn thiết kế dùng vào tệp task. Dùng token và component hiện có, chuyển thiết kế sang React Native và giữ hành vi theo Spec. HTML chỉ là tham chiếu. Xác nhận tài nguyên có quyền sử dụng trước khi phát hành.

Nếu màn hình cần thiết thiếu hoặc MCP không đọc được, ghi Screen ID/route, phạm vi ảnh hưởng và bằng chứng lỗi. Dùng chỉ dẫn đã được duyệt cho màn hình đó nếu có. Chặn phần UI cần quyết định thiết kế và tiếp tục phần độc lập trong cùng task khi có thể. Xin phép riêng trước khi sửa dự án Stitch. Giữ API key trong cấu hình kết nối phù hợp và loại khỏi mã nguồn, tài liệu, báo cáo.

## Bảo mật, lỗi và thay đổi

- Client nhận URL và publishable key Supabase qua `EXPO_PUBLIC_`, cùng origin public R2 khi resolver cần. Giữ credential DB, service role và key S3 trong secrets phía server. Loại token, presigned URL, link auth chứa token, email thật, ảnh thật và secret khỏi log/test fixture.
- R2 private giữ tắt public access. Backend xác minh JWT và role, giới hạn key/method/thời hạn, kiểm byte thật, quota và CORS allowlist. Giữ migration đã áp dụng, thêm migration mới khi cần và nghiệm thu dry-run, compatibility, rollback trước thao tác Cloud được duyệt.
- Bật RLS và grants tối thiểu cho dữ liệu exposed. Xác minh role và ownership phía server trước privileged RPC/Edge Function. Giữ auth redirect trong allowlist. Validate dữ liệu theo schema và constraints. Dùng Supabase local/test và dữ liệu tổng hợp khi chạy test.
- Giữ ảnh trong bộ nhớ hoặc file tạm của phiên, xoá đúng tài nguyên do app tạo khi kết thúc theo lifecycle. Xác nhận trước khi phá hủy dữ liệu. Giữ file đã tải hoặc lưu vào thư viện người dùng.
- Tái hiện lỗi bằng đầu vào an toàn, xác định nguyên nhân, sửa trong task và chạy hồi quy. Dùng mã lỗi/message phù hợp, bảo toàn dữ liệu khi retry và báo blocker có khả năng tái hiện. Nếu spec, UX hoặc kiến trúc cần đổi, nêu lý do, tác động, lựa chọn và tiêu chí rồi chờ phê duyệt thay đổi trước khi áp dụng phần phụ thuộc.
- Giữ ứng dụng Expo, code đang hoạt động và công nghệ đã chốt. Khởi tạo lại, xóa dữ liệu thật, mở rộng V2/V3 và thao tác phát sinh chi phí cần quyền phù hợp.

## Câu lệnh nhanh

| Người dùng nhập | Xử lý |
|---|---|
| `Thực hiện [Task ID]` hoặc chỉ nhập `[Task ID]` | Tra đúng task hoặc subtask. Chạy quy trình bên dưới trong phạm vi được chỉ định. |
| `Thực hiện task này` kèm tệp Markdown | Dùng Task ID từ tệp, xác nhận đường dẫn trong TASKS rồi áp dụng cùng quy trình. |
| `Review [Task ID]` | Đọc diff và mã liên quan, kiểm yêu cầu, bảo mật, test và bằng chứng. Báo findings theo mức độ và phạm vi. Sửa mã thuộc lệnh Fix hoặc Thực hiện. |
| `Fix [Task ID]` | Sửa findings còn mở của task, kiểm thử hồi quy và cập nhật bằng chứng. |
| `Task tiếp theo` | Dùng quy tắc chọn trong TASKS. Chờ nghiệm thu task đang ở cổng review trước khi tự chọn task khác. |
| `Kiểm tra tiến độ` | Đọc TASKS, checkbox và bằng chứng, báo tình trạng toàn bộ task, blocker và việc cần quyết định. |
| `Nghiệm thu [Task ID]` | Đối chiếu checklist và bằng chứng. Ghi lệnh phê duyệt của người dùng và cập nhật DONE khi đạt mọi tiêu chí còn hiệu lực. Giữ trạng thái phù hợp nếu còn thiếu bằng chứng. |

## Thực thi và kiểm thử

1. Đọc ngữ cảnh, kiểm tra dependency và cổng kỹ thuật, kiểm tra Git status, code/callers, bằng chứng đã có và diff chưa commit. Với subtask, đọc cả task cha và chỉ thực hiện phần được yêu cầu.
2. Với dependency cần thiết chưa đạt, ghi `BLOCKED` tại TASKS, chi tiết impediment tại tệp task hoặc build log và báo người dùng. Với phần được phép triển khai, đặt `IN_PROGRESS` trước khi sửa và nêu kế hoạch ngắn theo subtask. Phạm vi độc lập được quy định trong TASKS.
3. Thực hiện theo thứ tự, bảo toàn hành vi ngoài phạm vi. Tái sử dụng test hiện có, bổ sung test đúng rủi ro hoặc tiêu chí của task. Chạy `npm run lint`, `npm run typecheck`, `npm test` và `npx expo export --platform web` cho thay đổi app phù hợp, `npx expo-doctor` khi liên quan cấu hình/gói. Dùng test DB local cho RLS/migrations, Playwright cho Web, Maestro/dev build hoặc thiết bị thật cho luồng native. Dùng `npm.cmd` / `npx.cmd` khi PowerShell chặn shim.
4. Sửa lỗi thuộc task và chạy lại kiểm tra ảnh hưởng. Ghi command, exit code hoặc kết quả, môi trường, thiết bị/OS và phân biệt unit, mocked, bundle, manual và hardware. Ghi lý do cho test chưa chạy. Hồi quy build hay camera giả lập chỉ xác nhận phạm vi đã thực thi.
5. Review mã nguồn và đối chiếu từng tiêu chí nghiệm thu. Cập nhật TASKS, checklist task và [build log](docs/build-log.md) theo bằng chứng. Dùng `READY_FOR_REVIEW` khi đạt tiêu chí kỹ thuật và đang chờ người dùng nghiệm thu. Chỉ chuyển `DONE` khi người dùng đã nghiệm thu và mọi tiêu chí còn hiệu lực đều đạt.

## Git sau nghiệm thu

1. Sau khi task chuyển `DONE`, kiểm `git status`, `git diff` và `git diff --cached`. Stage riêng file hoặc từng hunk thuộc task đã nghiệm thu. Tránh `git add .` khi workspace có thay đổi của task khác.
2. Rà diff staged để loại API key, credential, `.env.local` và dữ liệu nhạy cảm. Tạo một commit riêng cho mỗi task, có mã task trong commit message.
3. Kiểm tra nhánh đích, remote và khả năng cập nhật fast-forward. Giải quyết xung đột an toàn trước khi push `origin/master` và xác minh remote sau push. Cấm force push. Báo mã commit, commit message và kết quả push.
4. Commit và push theo quy trình này không cấp quyền deploy production hay áp dụng migration remote.

## Task bị chặn

- Giữ `BLOCKED` và ghi nguyên nhân, tiêu chí còn thiếu cùng bước xác minh trong TASKS, checklist và build log. Đưa các ca còn thiếu vào kế hoạch kiểm thử tích hợp. Chỉ đánh dấu đạt khi có bằng chứng tương ứng.
- Giữ mã đang triển khai. Tách thay đổi theo task bằng phạm vi file/hunk hoặc worktree khi cần. Không đưa thay đổi của task `BLOCKED` vào commit của task đã nghiệm thu.
- Có thể tiếp tục task được giao nếu mọi dependency kỹ thuật bắt buộc cho phạm vi đó đã được kiểm chứng. Ghi rõ milestone đang dùng, phần còn thiếu và phạm vi ảnh hưởng. Các cổng thiết bị, tích hợp và phát hành vẫn được theo dõi cho task liên quan.

## Nghiệm thu theo môi trường

- Ghi rõ phạm vi được người dùng duyệt trong TASKS và checklist. Task có thể đạt `DONE` cho phạm vi Local khi mọi tiêu chí còn hiệu lực có bằng chứng. Phạm vi này không cấp quyền deploy.
- Ghi `DEFERRED` cho ca thiết bị, Development Build hoặc kiểm tra phát hành được duyệt chuyển sang TEST/DEPLOY. Chuyển ca, điều kiện và bằng chứng cần thu vào checklist giai đoạn đích. Không ghi PASS cho ca chưa chạy.

## Definition of Done

- Tất cả subtask bắt buộc và tiêu chí nghiệm thu có bằng chứng trên nền tảng được công bố, hoặc có điều chỉnh phạm vi đã được duyệt và lưu lại.
- Tất cả test bắt buộc đã đạt, hồi quy ngoài phạm vi được xử lý, rủi ro còn lại được mô tả rõ. Release paths giữ giới hạn quyền, riêng tư và dữ liệu.
- Có bằng chứng từ entry point của app đến chức năng mới và các bước liên quan đã có. Kiểm tra route active, guard, state và dữ liệu qua các màn hình bị ảnh hưởng khi bàn giao luồng người dùng.
- Báo cáo ghi file/luồng thay đổi, kết quả, môi trường, quyết định, vấn đề mở và việc tiếp theo. TASKS khớp checklist. Người dùng đã nghiệm thu rõ ràng trước khi ghi `DONE`.
