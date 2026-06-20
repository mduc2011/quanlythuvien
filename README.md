# Quản Lý Thư Viện

Hệ thống quản lý mượn sách với phân quyền User/Admin (Role-Based Access Control).

## Tech Stack

**Backend**
- FastAPI
- SQLAlchemy ORM
- PostgreSQL
- JWT Authentication (python-jose)
- Passlib (bcrypt) cho hash password

**Frontend**
- HTML / CSS / JavaScript thuần
- Gọi API qua `fetch()`

## Cấu trúc project
quan-ly-thu-vien/

├── backend/

│   ├── main.py            # entry point

│   ├── database.py        # kết nối PostgreSQL

│   ├── models.py          # định nghĩa bảng (User, Book, Borrow)

│   ├── dependencies.py    # xác thực & phân quyền

│   └── routes/

│       ├── auth.py        # đăng ký, đăng nhập

│       └── books.py       # CRUD sách, mượn sách

└── frontend/

├── index.html

├── style.css

└── app.js

## Tính năng

- Đăng ký / đăng nhập, mật khẩu được hash bằng bcrypt
- Xác thực bằng JWT, gắn kèm role trong token
- Phân quyền:
  - **User**: xem sách, mượn sách, xem lịch sử mượn của mình
  - **Admin**: thêm/xóa sách, xem toàn bộ lượt mượn trong hệ thống
- Bảo vệ route bằng FastAPI Dependency Injection (`Depends`)

## Cách chạy

### 1. Backend

```bash
cd backend
pip install -r requirements.txt
```

Tạo file `.env` trong `backend/`:
DB_PASSWORD=your_postgres_password

SECRET_KEY=your_secret_key

Tạo database trong PostgreSQL:
```sql
CREATE DATABASE thuvien_db;
```

Chạy server:
```bash
uvicorn main:app --reload
```

API docs (Swagger UI): `http://127.0.0.1:8000/docs`

### 2. Frontend

Mở trực tiếp `frontend/index.html` bằng trình duyệt.

> Lưu ý: backend cần bật CORS để frontend gọi được API (đã cấu hình sẵn trong `main.py`).

## Roadmap

- [x] CRUD sách
- [x] JWT Authentication
- [x] Role-based access control (User/Admin)
- [ ] Refresh Token
- [ ] Alembic migration
- [ ] Deploy