from fastapi import FastAPI
from database import Base, engine
from routes import auth, books
from fastapi.middleware.cors import CORSMiddleware



app = FastAPI(title="Quản lý Thư Viện")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],       # cho phép mọi nguồn gọi vào (chỉ dùng khi dev)
    allow_methods=["*"],
    allow_headers=["*"],
)

# Tạo tất cả bảng trong DB khi khởi động
Base.metadata.create_all(bind=engine)

# Đăng ký router
app.include_router(auth.router)
app.include_router(books.router)

@app.get("/")
def root():
    return {"message": "Thu vien API"}