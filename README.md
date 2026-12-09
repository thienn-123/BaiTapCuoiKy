# Learnova — Nền tảng lớp học trực tuyến

Ứng dụng MERN hỗ trợ học viên đăng ký khóa học, theo dõi tiến độ và nộp bài tập; giảng viên quản lý khóa học, bài học và chấm bài; quản trị viên quản lý người dùng và khóa học.

## Yêu cầu

- Node.js 18 trở lên
- MongoDB cục bộ hoặc MongoDB Atlas

## Cài đặt và chạy môi trường phát triển

1. Cài dependencies:

   ```bash
   npm install
   ```

2. Sao chép `.env.example` thành `.env` và cập nhật `MONGODB_URI` cùng `JWT_SECRET`.

3. Khởi động API và giao diện:

   ```bash
   npm run dev
   ```

4. Mở giao diện tại `http://localhost:5174`. API chạy tại `http://localhost:5473/api`.

Lệnh `npm start` chỉ khởi động API; dùng `npm run dev` để chạy đồng thời API và frontend trong quá trình phát triển.

## Build frontend

```bash
npm run build
```

## Vai trò tài khoản

Đăng ký công khai chỉ tạo tài khoản học viên hoặc giảng viên. Để cấp quyền quản trị, hãy tạo tài khoản thông thường rồi đổi trường `role` thành `admin` trong MongoDB. Mật khẩu được lưu dưới dạng bcrypt hash.

## API chính

- Xác thực: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- Khóa học: `GET/POST /api/courses`, `GET/PATCH/DELETE /api/courses/:id`
- Ghi danh và tiến độ: `POST /api/courses/:id/enroll`, `GET /api/courses/:id/enrollments`, `GET/PATCH /api/courses/:id/progress`
- Bài tập: `GET /api/assignments/course/:courseId`, `POST /api/assignments`, `POST /api/assignments/:id/submit`, `PATCH /api/assignments/:id/grade/:submissionId`
- Quản trị: `GET /api/admin/users`, `PATCH /api/admin/users/:id/block`, `GET/DELETE /api/admin/courses`

Các API cần xác thực sử dụng header `Authorization: Bearer <JWT>`. Tệp tải lên được lưu trong `server/uploads` (tối đa 20 MB).

## Cấu trúc dự án

```text
client/       Giao diện React và Vite
server/       API Express, routes, controllers, middleware và Mongoose models
```
