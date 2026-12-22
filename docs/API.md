# Hợp đồng REST

Version `/api/v1`. Swagger UI `/api/v1/docs`, JSON OpenAPI 3.1 `/api/v1/openapi.json`. Hợp đồng được sinh từ đăng ký route và Zod. Danh sách phân trang hỗ trợ `page`, `limit` tối đa 100. Giá trị enum dùng chữ thường như Frontend. `status` của project là trạng thái công bố. `projectState` là trạng thái thực hiện.

```json
{"success":true,"data":[],"meta":{"page":1,"limit":20,"total":0,"totalPages":0}}
```

```json
{"success":false,"error":{"code":"VALIDATION_ERROR","message":"Review the submitted fields.","details":[{"field":"email","message":"Invalid email address"}]}}
```

Các mutation yêu cầu `Origin` trong allowlist. `401` là phiên thiếu hoặc hết hạn, `403` là origin bị từ chối, `409` cho xung đột, `422` cho dữ liệu hợp lệ về cú pháp nhưng vi phạm schema/nghiệp vụ. Upload có thể trả `413` hoặc `415`. Thành công trả `200`, tạo mới trả `201`, một số thao tác trả `204` không có body.

## Public

| API | Ghi chú |
| --- | --- |
| `GET /profile`, `/skills`, `/experiences`, `/education`, `/certifications`, `/services` | Trả cấu trúc dịch `{en,vi}` để Frontend đổi ngôn ngữ; `/profile` trả null trước khi lưu. |
| `GET /projects`, `/projects/:slug` | Tìm kiếm tiêu đề/tóm tắt theo locale; lọc `tech`, `category`, `projectState`, `featured`; sắp xếp `display`, `newest`, `recently_updated`. Response chi tiết có `project`, `related`. |
| `GET /cv/:locale`, `/cv/:locale/view`, `/cv/:locale/download` | Metadata, PDF trực tuyến và tải PDF. Nếu ngôn ngữ chưa có bản hiện hành thì trả `404`. |
| `GET /media/:id` | Chỉ trả asset public được tham chiếu từ nội dung đang hiển thị. |
| `GET /github`, `/settings`, `/seo`, `/sitemap` | Activity công khai, allowlist cấu hình, SEO theo route/locale và dữ liệu sitemap. |
| `POST /inquiries` | JSON hoặc multipart, field tệp `files`. Gửi `Idempotency-Key` duy nhất cho mỗi yêu cầu và tái sử dụng khóa khi retry. Kiểm tra sự đồng ý, honeypot và giới hạn theo IP. |
| `POST /analytics/events` | `page_view`, `project_view`, `cta_click`. Server ghi `cv_download` sau khi gửi PDF hoàn tất. |

Ví dụ yêu cầu liên hệ:

```http
POST /api/v1/inquiries
Origin: https://tranngocminh.io.vn
Content-Type: application/json
Idempotency-Key: 3d1aab61-9aaf-465c-b65c-9b58634f9dfc

{"fullName":"Example Contact","email":"contact@example.test","type":"general","brief":"I would like to discuss a portfolio project.","privacyAccepted":true}
```

```json
{"success":true,"data":{"inquiryId":"c74918c1-78f6-4156-9e42-171ff8fab98f","status":"new","receivedAt":"2026-12-19T12:00:00.000Z"}}
```

## Admin

- `POST /admin/auth/login` trả `{user}` và cookie. `GET /admin/auth/session` kiểm tra phiên. `POST /admin/auth/logout` vô hiệu phiên.
- `/admin/profile` và `/admin/settings` đọc hoặc thay toàn bộ cấu hình. `/admin/seo` upsert theo route/locale, `/admin/seo/batch` lưu nhiều ghi đè trong một transaction.
- `/admin/projects`, `/admin/skill-groups`, `/admin/skills`, `/admin/experiences`, `/admin/education`, `/admin/certifications`, `/admin/services` có CRUD. Frontend dùng `PUT` batch với `items: [{id?, data}]` và `removeIds` để lưu nhóm chỉnh sửa atomic. `PUT /admin/skill-tree` lưu nhóm và kỹ năng chung transaction. Công nghệ liên kết dự án phải tồn tại.
- `/admin/customers` tìm theo tên/email và chỉnh dữ liệu danh bạ. `/admin/inquiries` có tìm/lọc, chuyển trạng thái, xóa mềm. `/:id/notes`, `/:id/history` có phân trang. File lead tải qua `/:id/attachments/:assetId`.
- `POST /admin/cv` nhận một PDF qua multipart với `locale`, `version`, `files`. `POST /admin/cv/:id/publish` và `/archive` đổi trạng thái, `GET /admin/cv` trả phiên bản và lượt tải ghi nhận.
- `POST /admin/media` nhận một tệp qua `files`, cùng `folder` và `visibility`. Chủ sở hữu có thể tải qua `/admin/media/:id/download`. Backend từ chối xóa tệp được tham chiếu.
- `GET /admin/dashboard` hỗ trợ `range=today|7d|30d|custom`, `from`, `to`, `interval=daily|weekly|monthly`. Ngày cuối trong kỳ là ngày bao gồm. Tối đa 366 ngày.
- `/admin/notifications` hỗ trợ lọc theo kênh/trạng thái. `POST /admin/notifications/:id/read` đánh dấu đã đọc. `POST /admin/notifications/:id/retry` khởi tạo chu kỳ gửi lại Telegram cho thông báo gửi thất bại.

## Định nghĩa số liệu

- Phiên kéo dài theo thời gian bất hoạt 30 phút, bắt đầu từ một page view hợp lệ. ID phiên ngẫu nhiên đặt trong cookie first-party. Nguồn lấy từ UTM đã kiểm tra hoặc hostname referrer; thiết bị suy ra từ user agent. IP và user agent thô không được lưu. Quốc gia chưa được suy diễn khi chưa có nguồn địa lý đáng tin cậy.
- Mẫu số conversion là số phiên bắt đầu trong kỳ. Tử số là số phiên trong mẫu số có ít nhất một lead hợp lệ cũng được tạo trong kỳ. Lead không liên kết cookie vẫn vào KPI CRM. Mẫu số 0 trả `null`.
- Leads by status là trạng thái hiện tại của các lead được tạo trong kỳ, loại lead xóa mềm. Lịch sử riêng dùng để đối chiếu. CV downloads theo phiên bản và lượt xem dự án tính trên sự kiện còn trong cửa sổ retention. Kỳ ngày/tuần/tháng tổng hợp theo giờ Việt Nam; tuần bắt đầu thứ Hai.
- Loại phiên Admin còn hiệu lực, Development, user agent bot nhận diện được và các yêu cầu gửi DNT hoặc GPC. Trình duyệt có thể chặn cookie. Các biện pháp này giảm đếm trùng và bot phổ biến; số liệu không đại diện cho người dùng duy nhất.
