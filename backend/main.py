from fastapi import FastAPI
from database import Base, engine
from routes import auth, books
from fastapi.middleware.cors import CORSMiddleware



app = FastAPI(title="Quản lý Thư Viện")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Cho phép tất cả các domain/origin truy cập
    allow_credentials=True,
    allow_methods=["*"],  # Cho phép mọi phương thức (GET, POST, PUT, DELETE...)
    allow_headers=["*"],  # Cho phép mọi header
)

# Tạo tất cả bảng trong DB khi khởi động
Base.metadata.create_all(bind=engine)

# Đăng ký router
app.include_router(auth.router)
app.include_router(books.router)

@app.get("/")
def root():
    return {"message": "Thu vien API"}