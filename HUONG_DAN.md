# Đưa website lên mạng (khoảng 15 phút, miễn phí)

## Bước 1. Tạo nơi lưu dữ liệu (Google Sheet)

1. Vào <https://sheets.new>, đặt tên bảng tính, ví dụ `Bank Công Đức`. Giữ bảng này riêng tư vì có email thành viên.
2. Chọn **Extensions > Apps Script** (Tiện ích mở rộng > Apps Script).
3. Xoá hết mã có sẵn, dán toàn bộ nội dung file `apps-script/Code.gs`, rồi bấm Save.
4. Bấm **Deploy > New deployment**, bấm bánh răng, chọn **Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone** (không chọn "Anyone with Google account")
5. Bấm **Deploy**, rồi **Authorize access**. Nếu Google báo "Google hasn't verified this app", chọn **Advanced > Go to (tên dự án)**. Đây là mã của chính bạn.
6. Sao chép **Web app URL** (kết thúc bằng `/exec`).

## Bước 2. Nối website với Sheet

Mở `config.js`, dán URL vào:

```js
API_URL: "https://script.google.com/macros/s/..../exec",
```

## Bước 3. Đưa lên GitHub Pages

1. Đăng nhập <https://github.com>, tạo repository mới, loại **Public**, ví dụ `bank-cong-duc`.
2. Chọn **uploading an existing file**, kéo thả: `index.html`, `style.css`, `app.js`, `config.js`, `kinh_vo_luong_tho.pdf` và thư mục `assets`. Bấm **Commit changes**.
3. Vào **Settings > Pages**: Source chọn **Deploy from a branch**, Branch chọn **main** và **/(root)**, bấm **Save**.
4. Sau 1 đến 2 phút, trang chạy ở `https://TEN-GITHUB.github.io/bank-cong-duc/`.

## Quản lý về sau

- **Sửa pháp danh hoặc email**: sửa trong tab `ThanhVien`. Không sửa cột `id`.
- **Xoá biến ghi nhầm**: thành viên tự bấm "Xoá" (30 biến mới nhất), hoặc bạn xoá dòng trong tab `BienKinh`.
- **Xoá thành viên**: xoá dòng trong `ThanhVien`; các biến của người đó không còn được tính.
- **Sửa Code.gs**: sau khi sửa, vào **Deploy > Manage deployments > Edit > Version: New version > Deploy** để giữ nguyên URL.
