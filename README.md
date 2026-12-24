# Ronin Cloud
Chạy: `npm i && npm run dev`. Deploy: push lên GitHub, Vercel > Import > Deploy (không cần biến môi trường).

- MEGA: email + mật khẩu (+ mã 2FA nếu bật).
- Dropbox: tạo app tại dropbox.com/developers/apps, bật quyền files.metadata.read, files.content.read/write, sharing.read/write, account_info.read, rồi Generate access token (hết hạn sau vài giờ). Upload tối đa 150 MB/file.
- Liên kết: lưu link Google Drive, MediaFire... (chỉ nằm trên trình duyệt này).

File đi thẳng từ trình duyệt tới kho nên không vướng giới hạn 4,5 MB của Vercel. Thông tin đăng nhập chỉ giữ trong tab hiện tại.
