# Vận hành trên Linux VPS

## Chuẩn bị Compose và Nginx

Cần Docker Engine, Docker Compose v2, Bash, Python 3 (kiểm tra archive trong restore), `flock` và TLS certificate. Chỉ mở HTTP/HTTPS và cổng SSH cần thiết trên firewall. MySQL, Express và Next.js giao tiếp trong mạng Compose. Cấu hình mặc định dành địa chỉ `172.31.238.10` cho Nginx trên mạng API. Nếu subnet trùng hạ tầng hiện tại, đặt `API_GATEWAY_SUBNET` và `NGINX_PROXY_IP` tương ứng; Compose chuyển địa chỉ proxy cho Express. Nginx ghi đè các header proxy bằng dữ liệu kết nối thật, Express chỉ tin địa chỉ proxy đã cấu hình.

1. Đưa source và các file Compose/Nginx/script vào `/opt/portfolio`. Đồng bộ cấu hình cùng commit đã build. Sao chép `.env.example` ở gốc thành `.env`; giữ quyền đọc giới hạn và điền domain, database, image cùng các secret.
   Có thể dùng `MIGRATION_DATABASE_URL` cho tài khoản migration. Khi tách quyền, cấp cho `DATABASE_URL` chỉ SELECT/INSERT/UPDATE/DELETE trên schema ứng dụng rồi dùng tài khoản migration cho DDL. Tài khoản tạo bởi image MySQL mặc định có quyền trên schema được khai báo.
2. Cấp certificate cho domain rồi gắn đường dẫn gốc Let’s Encrypt đọc được bởi container theo biến `TLS_DIR`. Nginx kỳ vọng `live/<DOMAIN>/fullchain.pem` và `privkey.pem`. Dùng Certbot ở host theo quy trình TLS hiện có; khi renew, reload Nginx bằng `docker compose exec nginx nginx -s reload`.
3. Với image tự build, lấy đúng `NEXT_PUBLIC_SITE_URL` của môi trường:

   ```bash
   docker build -t portfolio-backend:local backend
   docker build --build-arg NEXT_PUBLIC_SITE_URL=https://tranngocminh.io.vn -t portfolio-frontend:local frontend
   docker compose config --quiet
   docker compose up -d --wait mysql
   docker compose --profile ops run --rm migrate
   docker compose up -d --wait backend frontend nginx
   ```

4. Provision Admin bằng lệnh sau, chuẩn bị `OWNER_EMAIL` và `OWNER_NAME` trong shell triển khai. Lệnh này cũng dùng để đổi mật khẩu và kết thúc các phiên cũ.

   ```bash
   read -rs -p 'Owner password: ' owner_password
   printf '\n'
   printf '%s\n' "$owner_password" | docker compose run --rm -T \
     -e "OWNER_EMAIL=$OWNER_EMAIL" -e "OWNER_NAME=$OWNER_NAME" backend node dist/owner.js
   unset owner_password
   ```

5. Kiểm tra `/readyz`, `/robots.txt`, `/sitemap.xml`, `/api/v1/openapi.json` và luồng Admin. Tải lên CV/ảnh thực, duyệt nội dung song ngữ, xác minh quyền công khai và thiết lập privacy/retention trước khi bật analytics.
6. Tích hợp Telegram bằng token và chat ID qua biến môi trường. Nhắn bot hoặc cấp quyền trong group theo chế độ dùng thực tế. Kiểm tra một form staging và thông báo. Đặt `GITHUB_USERNAME` của tài khoản đã duyệt. Có thể dùng `CLAMD_HOST` và `CLAMD_PORT` cho ClamAV TCP nằm trong mạng kín. Đặt giới hạn InStream tối thiểu 10 MiB. Lỗi scanner đã cấu hình sẽ tạm chặn upload.

## GitHub Actions trên VPS dùng chung

Workflow [Portfolio CI and release](../.github/workflows/portfolio.yml) chạy lint, typecheck, test, audit và build trên Linux. Khi push vào `main` hoặc chạy thủ công với `deploy=true` trên `main`, workflow gửi bản build tới tài khoản `portfolio-deploy` qua SSH cổng `24700`. Đặt khóa riêng của tài khoản này vào secret `PORTFOLIO_DEPLOY_KEY` và khóa máy chủ đã xác thực vào biến `PORTFOLIO_KNOWN_HOSTS` trong môi trường `production`.

Để cập nhật giao diện hoặc chức năng từ Fork, commit và push lên `main`, sau đó theo dõi hai job `verify` và `deploy` trong tab Actions của GitHub. Dữ liệu đã lưu qua trang Admin và các media đã tải lên tiếp tục được sử dụng từ MySQL và thư mục upload trên VPS.

Nếu GitHub chưa tạo workflow cho sự kiện push, timer `minh-portfolio-watch.timer` kiểm tra nhánh `main` mỗi 60 giây. Script [watch-github-release.mjs](../deploy/scripts/watch-github-release.mjs) đối chiếu commit đang chạy với GitHub, kiểm tra run hiện có rồi mới yêu cầu workflow deploy. Token Fine-grained chỉ cần quyền Actions đọc/ghi trên repo `minh-portfolio`, được lưu tại `/etc/minh-portfolio/github-actions.token` (root, quyền 600). Khi token hết hạn, thay file bằng token mới rồi chạy `systemctl start minh-portfolio-watch.service`. Xem nhật ký bằng `journalctl -u minh-portfolio-watch.service -n 30 --no-pager`. Đối với commit đã bị lỗi ở CI hoặc deploy, xử lý lỗi rồi push bản sửa hoặc chạy lại workflow.

Trên VPS đang dùng, tài khoản deploy chỉ chạy [script nhận release](../deploy/scripts/receive-vps-release.sh) và chỉ có quyền khởi động lại hai service systemd của portfolio. Script đưa bản build vào `/opt/minh-portfolio/releases`, chuyển symlink `/opt/minh-portfolio/live/current`, rồi kiểm tra trang chủ và API qua HTTPS. Nếu kiểm tra lỗi, script chuyển lại release trước. Cấu hình Nginx, MySQL, dữ liệu tải lên và dịch vụ Hải Premium nằm ngoài phạm vi cập nhật.

Release có thay đổi migration cần được sao lưu, kiểm tra và migrate riêng trên database portfolio. Sau khi migrate thành công, cập nhật `/opt/minh-portfolio/approved-migrations` bằng bộ migration đã áp dụng rồi chạy lại workflow. Nếu cập nhật script nhận release, quản trị viên cần cài bản mới vào `/usr/local/libexec/minh-portfolio-deploy`.

## Backup và restore

Lịch gợi ý là chạy `bash deploy/scripts/backup.sh /srv/backups/portfolio` vào lúc ít truy cập. Script dừng Backend trong lúc sao lưu MySQL và Upload volume để hai bản sao cùng thời điểm. Kiểm tra stdout, trạng thái dịch vụ và `SHA256SUMS`. Dùng kho sao lưu có mã hóa, ACL giới hạn, bản sao ngoài VPS và lịch retention do chủ sở hữu phê duyệt. Hash checksum kiểm tra tính toàn vẹn; quyền kiểm soát thư mục backup vẫn cần được bảo vệ.

Phục hồi thử vào Compose project và volume riêng. Chỉ dùng snapshot tin cậy. Chạy từ cấu hình có cùng tên database và tài khoản đã được cấp migration. Ví dụ:

```bash
bash deploy/scripts/restore.sh /srv/backups/portfolio/YYYYMMDDTHHMMSSZ \
  --empty-environment portfolio_restore_staging
```

Script kiểm tra DB và thư mục upload trống, từ chối path bất hợp lệ trong archive và phục hồi dữ liệu vào project staging. Dùng cấu hình cổng/domain staging và subnet không trùng trước khi khởi động đầy đủ. Kiểm tra số record, quyền truy cập, CV và file khách riêng tư trước khi lên kế hoạch cutover. Bản sao chứa CRM và phiên, vì vậy môi trường restore phải được bảo vệ bằng quyền tương đương Production. Khi đưa bản sao lên môi trường phục vụ người thực, provision lại chủ sở hữu để vô hiệu mọi phiên được phục hồi.

## Xử lý sự cố

| Vấn đề | Kiểm tra |
| --- | --- |
| `/readyz` trả 503 | MySQL health, migration journal, DSN và quyền truy cập. Cổng MySQL chỉ tồn tại trên mạng nội bộ. |
| `403 ORIGIN_DENIED` hoặc login không lưu phiên | Kiểm tra HTTPS, domain chính xác, Origin, CORS và cookie. UI production cùng origin qua `/api/v1`. |
| Không có dữ liệu CV hoặc ảnh | Công bố bản CV đúng locale. Kiểm tra ID asset, loại tệp, tham chiếu còn công khai và Upload volume. |
| Telegram lỗi | Mở trạng thái outbox, kiểm tra bot/chat ID, giới hạn Telegram và egress HTTPS. Dùng retry khi đã xử lý nguyên nhân. |
| Nhiều lỗi 5xx, timeout hoặc đĩa đầy | Đối chiếu request ID, log được lọc, thời gian query, dung lượng upload/DB và số kết nối. Đặt cảnh báo health, 5xx, CPU/RAM/disk theo số đo staging. |
| Upload hợp lệ bị từ chối | So sánh MIME, chữ ký file, giới hạn 10 MiB/tệp, mức 32 MiB Nginx và kết nối scanner. Upload tệp thử ở staging. |
| GDPR/retention | Analytics job xóa theo `ANALYTICS_RETENTION_DAYS`. CRM xóa mềm; dùng quy trình lưu/xóa đã duyệt và xử lý bản sao theo chính sách dữ liệu. |

Ngưỡng tải, tài nguyên nếu chia sẻ VPS với ứng dụng khác, thời hạn giữ CRM, backup RPO/RTO và nội dung công khai cần được chốt trước khi nghiệm thu vận hành.
