# 🐾 PawsWork — Hệ Thống Chăm Sóc và Tạo Việc Làm Cho Thú Cưng

> _Nền tảng cho phép chủ thú cưng gửi gắm nhưng pet yêu của mình để làm việc khác mà vẫn an tâm, đồng thời có thể kiếm thêm thu nhập từ chúng_

---

## Giới Thiệu Hệ Thống

**PawsWork** là một ứng dụng được xây dựng nhằm mục đích tạo chỗ gửi gắm và tạo công việc cho các pet, đồng thời kết nối với các quán caffe chó mèo để họ có thể tuyển nhân viên(pet) vào làm việc.

Hệ thống phục vụ đối tượng chính:
- 🐶 **Chủ thú cưng** — tìm kiếm nơi chăm sóc đáng tin cậy đồng thời muốn có thêm thu nhập

Tính năng nổi bật:
- ✅ Đăng ký / đăng nhập tài khoản (chủ thú cưng)
- ✅ Đặt lịch làm việc
- ✅ Nhận thu nhập thêm
- ✅ Trang quản trị (Admin Dashboard) quản lý người dùng và nội dung

**Link demo :** [https://drive.google.com/drive/folders/1O4jUKyDt4-vlPs_bnF3aCijpNCEx-LzA?usp=sharing](https://drive.google.com/drive/folders/1O4jUKyDt4-vlPs_bnF3aCijpNCEx-LzA?usp=sharing)

---

## 👥 Danh Sách Thành Viên

| STT | Họ và Tên | MSSV |
|:---:|-----------|------|
| 1 | [Nguyễn Văn Phan] | [23810310309]
| 2 | [Nguyễn Minh Khiêm] | [23810310305]
| 3 | [Lê Đức Tài] | [23810310296]


---

## 📋 Phân Công Nhiệm Vụ

| STT | Họ và Tên | MSSV | Nhiệm vụ |
|:---:|-----------|------|----------|
| 1 | [Nguyễn Văn Phan] | [23810310309] | - Trưởng nhóm, quản lý tiến độ <br> - Thiết kế giao diện(Figma): ví tiền, nhật ký, khác <br> - Frontend: ví tiền, nhật ký, khác <br> - Viết báo cáo <br> - Backend: API <br>|
| 2 | [Nguyễn Minh Khiêm] | [23810310305] |  - Thiết kế giao diện(Figma): trang chủ, thú cưng, đặt lịch <br> - Thiết kế CSDL <br> - Viết báo cáo  <br> - Fronend: trang chủ, thú cưng|
| 3 | [Lê Đức Tài] | [23810310296] | - Backend: CSDL <br> - Tích hợp hệ thống thông báo <br> - Deploy & cấu hình server <br> - Viết báo cáo <br> - Froned: đặt lịch|

---

## 🛠️ Công Nghệ Sử Dụng

### Frontend
| Công nghệ | Phiên bản | Mục đích |
|-----------|:---------:|----------|
| [React Native] | SDK 54 | Xây dựng giao diện |
| [AsyncStorage] | 2.2.0 | Lưu token bảo mật |
| [Axios / Fetch API] | — | Giao tiếp với backend API |

### Backend
| Công nghệ | Phiên bản | Mục đích |
|-----------|:---------:|----------|
| [ASP.NET Core Web API] | 8.0 | Runtime / Framework server |
| [Express.js / FastAPI / ...] | — | Xây dựng RESTful API |
| JWT | — | Xác thực & phân quyền người dùng |

### Cơ Sở Dữ Liệu
| Công nghệ | Phiên bản | Mục đích |
|-----------|:---------:|----------|
| [SQL server] | — | Lưu trữ dữ liệu chính |

### Công Cụ & Dịch Vụ
| Công cụ | Mục đích |
|---------|----------|
| Git & GitHub | Quản lý mã nguồn, làm việc nhóm |
| Figma | Thiết kế UI/UX |
| Swager | quản lý API |
| [SSMS] | — | Quản lý database |
| VS Code | IDE phát triển |

---

## ⚙️ Hướng Dẫn Cài Đặt

### Yêu Cầu Hệ Thống

Trước khi cài đặt, hãy đảm bảo máy bạn đã có:

- [Node.js](https://nodejs.org/) >= 20.x
- SQL server
- [Git](https://git-scm.com/)
- npm >= 10.x hoặc yarn >= 1.x
- ASP.Net framework 8.0

---

### Bước 1: Clone Repository

```bash
cd pawswork
git clone https://github.com/phandaddy/PawWorkMobile
```

---

### Bước 2: Cài Đặt Backend

- Vào thư mục "ServerPawWork"
- Vào dự án thông qua file "ServerPawWork.slnx"
- Truy cập file "appsetting.json" và đổi tên server CSDL theo server cơ sở dữ liệu của bạn
- Chuyển chế độ f5 sang "http"

---

### Bước 3: Khởi Tạo Cơ Sở Dữ Liệu

- Vào SSMS kết nối với CSDL của bạn và chạy script "datascript.sql"

---

### Bước 4: Cài Đặt Frontend

```bash
# Mở terminal mới, di chuyển vào thư mục frontend
cd PawsWork

# Cài đặt dependencies
npm install

````

---

### Bước 5: Chạy Ứng Dụng

- Bấm f5 để tiến hành chạy server( nếu gặp lỗi Ctrl + Shift + B để build lại dự án)

**Chạy Frontend** _(mở terminal mới)_:
```bash
cd PawsWork
npx expo start

```

### 👤 Tài Khoản Mặc Định (sau khi chạy seed)

| Vai trò | Email | Mật khẩu |
|---------|-------|----------|
| Owner | khachhang@pawswork.com | kh123 |


Link deploy: https://expo.dev/accounts/phandaddy/projects/PawsWork/builds/8fc26064-30d4-47aa-a082-a81532fc91c8?fbclid=IwY2xjawRv-qNleHRuA2FlbQIxMABicmlkETFYMW5zR1ZzbXhvZENHN3F0c3J0YwZhcHBfaWQQMjIyMDM5MTc4ODIwMDg5MgABHh64WaEuhAOCLXI1DJzJ7JKGUxItuvD0q2-jzE1kyVuz6v_x2JOVcu0YPTED_aem_t3atcfLXORWXnJa8jpU2bg

