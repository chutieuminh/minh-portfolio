# MySQL và ERD

`backend/src/db/schema.ts` mô tả schema thực thi. Migration SQL và snapshot sinh từ schema nằm trong `backend/migrations`. Production áp dụng migration đã duyệt theo thứ tự journal. Tạo migration mới bằng `npm run db:generate`, đọc SQL và kiểm tra trên schema staging trước khi phát hành.

```mermaid
erDiagram
    ADMINS ||--o{ ADMIN_SESSIONS : authenticates
    SKILL_GROUPS ||--o{ SKILLS : contains
    SKILLS ||--o{ PROJECT_SKILLS : links
    PROJECTS ||--o{ PROJECT_SKILLS : uses
    PROJECTS ||--o{ PROJECT_TRANSLATIONS : translates
    PROJECTS ||--o{ PROJECT_MEDIA : displays
    PROJECTS ||--o{ PROJECT_SLUG_REDIRECTS : reserves
    MEDIA o|--o{ PROJECTS : thumbnail
    MEDIA o|--o{ PROJECT_MEDIA : stores
    MEDIA o|--o{ SITE_SETTINGS : displays
    MEDIA o|--o{ SEO_METADATA : displays
    MEDIA o|--o{ CAREER_ITEMS : certifies
    CUSTOMERS ||--o{ INQUIRIES : submits
    SERVICES o|--o{ INQUIRIES : requested
    INQUIRIES ||--o{ INQUIRY_NOTES : has
    INQUIRIES ||--o{ INQUIRY_STATUS_HISTORY : tracks
    INQUIRIES ||--o{ INQUIRY_ATTACHMENTS : has
    MEDIA ||--o| INQUIRY_ATTACHMENTS : stores
    INQUIRIES ||--o{ NOTIFICATIONS : creates
    MEDIA ||--o{ CV_VERSIONS : stores
    CV_VERSIONS o|--o| CV_CURRENT : points_to
    TRAFFIC_SESSIONS o|--o{ ANALYTICS_EVENTS : groups
    TRAFFIC_SESSIONS o|--o{ INQUIRIES : converts
```

| Quyết định | Cách triển khai |
| --- | --- |
| Định danh | UUID cho record nghiệp vụ và khóa chính cố định của chủ sở hữu. FK và index áp dụng với thuộc tính thường xuyên truy vấn. |
| Bản dịch | Tên và tóm tắt dự án tách theo locale để hỗ trợ truy vấn từ khóa. Bio, case-study blocks, mô tả dịch vụ và nội dung nghề nghiệp dùng JSON có Zod schema, cập nhật cùng bản ghi. |
| Danh mục dự án | Enum phía API với năm danh mục Frontend đang sử dụng. Trạng thái công bố và tiến độ là hai cột độc lập. |
| Kinh nghiệm, học vấn, chứng chỉ | Dùng `career_items` với discriminator, ngày và độ hiển thị chung. Payload của từng loại có schema riêng. |
| Hồ sơ và cấu hình | Các khóa singleton `profile`, `settings` và `favicon`. SEO lưu riêng theo cặp route/locale. Bí mật sống trong cấu hình tiến trình. |
| CRM | Lưu thông tin liên hệ đã gửi trên từng lead, nhóm khách theo email đã trim/lowercase. Customer edit không sửa thông tin lịch sử trên các brief. Lead xóa mềm. Ghi chú, lịch sử và trạng thái là các bảng riêng. |
| CV | Cặp locale/version duy nhất. Bảng `cv_current` có tối đa một hàng mỗi locale và FK tổng hợp buộc phiên bản cùng locale. Luồng publish giữ khóa trên hàng locale, archive bản cũ và thay con trỏ trong cùng transaction. |
| Media | Tên storage UUID, metadata trong MySQL. DB từ chối xóa asset còn tham chiếu. File được ghi trước transaction và job dọn file thiếu bản ghi sau ít nhất một giờ. |
| Analytics | `traffic_sessions` lưu phân nhóm nguồn và thiết bị. `analytics_events` có index thời gian và loại sự kiện. Session hết retention được xóa và FK lead được đặt null để giữ CRM. |
| Idempotency | Hash khóa gửi form duy nhất và hash dữ liệu cùng file. Gửi lại cùng khóa và nội dung trả mã yêu cầu cũ. Thay đổi dữ liệu với cùng khóa trả conflict. |

MySQL lưu ngày/giờ UTC với mili-giây. API serialize thành ISO 8601. Dashboard chỉ chuyển ngày lịch sang `Asia/Ho_Chi_Minh` trong query tổng hợp. Ngày nghiệp vụ như ngày bắt đầu, kết thúc và hạn dự kiến là ngày lịch `YYYY-MM-DD`.

## Migration và seed

Lệnh migrate lấy MySQL advisory lock theo connection. DDL MySQL có thể auto-commit. Ưu tiên migration thêm cột/bảng tương thích với image trước để rollback ứng dụng an toàn. Nếu migration gián đoạn, kiểm tra SQL đã áp dụng và journal trước khi tiếp tục. Dùng backup/restore môi trường riêng cho migration có nguy cơ làm mất dữ liệu.

Seed được chặn trừ khi `NODE_ENV=development` và `ALLOW_DEV_SEED=true`. Dữ liệu production cần tải từ nội dung đã duyệt. Các bộ đếm chỉ hình thành từ dữ liệu lưu qua luồng thật.
