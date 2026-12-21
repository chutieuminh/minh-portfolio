# Portfolio Trần Ngọc Minh

Portfolio Next.js và API Express quản lý nội dung Việt–Anh, phiên Admin một chủ sở hữu, CRM, CV, tài sản và thống kê first-party. Tài liệu BA phiên bản 1.0 là đặc tả nghiệp vụ. Các giá trị còn chờ xác nhận trong BA được cấu hình theo môi trường.

| Thành phần | Vị trí |
| --- | --- |
| API Express, TypeScript strict, Drizzle | [backend](backend) |
| MySQL schema và migrations | [Schema](backend/src/db/schema.ts), [migrations](backend/migrations) |
| Next.js và API client | [frontend](frontend), [client](frontend/src/lib/api/client.ts) |
| Hợp đồng REST | [API](docs/API.md) |
| Thiết kế dữ liệu | [ERD](docs/DATABASE.md) |
| Cài VPS, CI/CD, sao lưu và xử lý sự cố | [Vận hành](docs/DEPLOYMENT.md) |

## Chạy Development

Cần Node.js 24, npm và MySQL 8.0.45 hoặc MySQL 8.4 LTS. Tạo database riêng bằng MySQL với bộ ký tự `utf8mb4`. Cấu hình timezone database UTC. Dùng tài khoản có quyền migration trên database Development.

1. Ở `backend/`, sao chép `.env.example` thành `.env`, sửa `DATABASE_URL` theo MySQL đang chạy. Chạy `npm ci` rồi `npm run build`.
2. Chạy `npm run db:migrate`. Với môi trường Development, có thể đặt `ALLOW_DEV_SEED=true` và chạy `npm run db:seed`. Seed chỉ tạo bốn dịch vụ nháp và tên site Development.
3. Provision chủ sở hữu bằng `npm run db:owner`. Đặt `OWNER_EMAIL`, `OWNER_NAME` và truyền mật khẩu dài tối thiểu 16 ký tự qua stdin. Ví dụ Bash:

   ```bash
   export OWNER_EMAIL='owner@example.test' OWNER_NAME='Trần Ngọc Minh'
   read -rs -p 'Owner password: ' owner_password
   printf '\n'
   printf '%s\n' "$owner_password" | npm run db:owner
   unset owner_password
   ```

4. Chạy `npm run dev` trong Backend. Express mặc định ở `localhost:4000`.
5. Ở `frontend/`, chạy `npm ci`. Trong `.env.local` đặt `NEXT_PUBLIC_API_BASE_URL=/api/v1` và `NEXT_PUBLIC_USE_MOCK_API=false`. Chạy `npm run dev` rồi mở `http://localhost:3001`. Next.js chuyển tiếp `/api/v1` sang Express trong Development.

Swagger UI ở `http://localhost:4000/api/v1/docs`. Dùng `http://localhost:3001/api/v1/docs` để gọi các thao tác Admin trong trình duyệt với cùng origin và cookie. Mở `/admin/login` để quản lý nội dung. Tạo nhóm kỹ năng và công nghệ trước khi liên kết stack với dự án. Tải ảnh công khai lên Media và dùng ID ảnh để gắn avatar hoặc thumbnail. Dịch vụ phải được công bố trước khi xuất hiện trong brief.

## Kiểm thử

```bash
cd backend
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm audit --audit-level=moderate

# Dùng một schema test trống đã tạo riêng.
export NODE_ENV=test
export DATABASE_URL='mysql://test_user:replace@127.0.0.1:3306/portfolio_test'
npm run db:migrate
npm run test:integration
```

Suite tích hợp ghi fixture vào schema riêng `portfolio_test` hoặc `portfolio_test_<suffix>`. Dùng schema mới khi chạy lại. Suite khởi động Express trên cổng ngẫu nhiên, làm việc với MySQL thật và dùng Telegram giả lập. Tệp kiểm thử lưu trong thư mục tạm.

Trong `frontend/`, chạy `npm run lint`, `npm run typecheck`, `npm run build` và `npm audit --omit=dev --audit-level=high`. Build Next.js cần truy cập font tại Google Fonts theo cấu hình typography hiện có.

## Quyết định kỹ thuật

- MySQL lưu session với token băm và hết hạn sau tám giờ. Cookie có `HttpOnly`, `SameSite=Strict` và `Secure` trong Production. Mọi mutation kiểm tra Origin. Đổi thông tin đăng nhập thu hồi các phiên hiện có.
- Dự án có trạng thái công bố độc lập với tiến độ. Tên slug cũ đã dành được chuyển hướng 308 khi dự án đang Published. Public API, sitemap và đường dẫn ảnh dự án cùng theo trạng thái công bố.
- Mỗi lead tạo lịch sử NEW và thông báo Admin trong cùng transaction. Outbox Telegram có lease, timeout, exponential backoff và tối đa năm lượt tự động mỗi chu kỳ. Nếu Telegram đã nhận thông báo nhưng tiến trình mất kết nối trước khi ghi trạng thái thì retry có thể gửi trùng.
- Media lưu ngoài thư mục công khai. Upload chấp nhận PDF, PNG và JPEG, tối đa 10 MiB/tệp và ba tệp cho một lead. CV chỉ chấp nhận PDF. Nếu cấu hình ClamAV, upload chỉ tiếp tục khi quét thành công.
- Analytics tắt mặc định và luôn tắt trong Development. Chi tiết cohort, giới hạn nhận diện bot và retention nằm trong [hợp đồng API](docs/API.md).
- URL GitHub và demo được kiểm tra định dạng. Chỉ nhập repo, ảnh, Case Study và kết quả đã được phép công bố. Dữ liệu hoạt động GitHub lấy qua API công khai; thống kê commit có thể rỗng khi GitHub không trả số liệu.
