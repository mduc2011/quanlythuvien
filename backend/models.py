from sqlalchemy import Column, Integer, String, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime
from enum import Enum

# --- Enum định nghĩa các giá trị role hợp lệ ---
class RoleEnum(str, Enum):
    user  = "user"
    admin = "admin"
# str + enum.Enum → SQLAlchemy lưu xuống DB dạng string "user"/"admin"

# --- Bảng users ---
class User(Base):
    __tablename__ = "users"

    id       = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    password = Column(String)                        # sẽ hash bằng bcrypt
    role     = Column(String, default=RoleEnum.user) # mặc định là "user"

    # relationship: từ 1 user, truy cập danh sách sách đang mượn
    borrows  = relationship("Borrow", back_populates="user")

# --- Bảng books ---
class Book(Base):
    __tablename__ = "books"

    id        = Column(Integer, primary_key=True, index=True)
    title     = Column(String, nullable=False)
    author    = Column(String)
    quantity  = Column(Integer, default=1)  # số lượng còn trong kho

    borrows   = relationship("Borrow", back_populates="book")

# --- Bảng borrows (lịch sử mượn sách) ---
class Borrow(Base):
    __tablename__ = "borrows"

    id          = Column(Integer, primary_key=True, index=True)
    user_id     = Column(Integer, ForeignKey("users.id"))
    book_id     = Column(Integer, ForeignKey("books.id"))
    borrowed_at = Column(String, default=str(datetime.now()))
    returned    = Column(Integer, default=0)  # 0 = chưa trả, 1 = đã trả

    # relationship 2 chiều
    user = relationship("User", back_populates="borrows")
    book = relationship("Book", back_populates="borrows")