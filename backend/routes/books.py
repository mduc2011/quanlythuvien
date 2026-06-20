from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from database import get_db
from dependencies import get_current_user, require_admin
import models

router = APIRouter(prefix="/books", tags=["Books"])

class BookSchema(BaseModel):
    title:    str
    author:   str
    quantity: int = 1

# ✅ USER + ADMIN: Xem danh sách sách
@router.get("/")
def get_books(
    db:   Session    = Depends(get_db),
    user: models.User = Depends(get_current_user)  # chỉ cần đăng nhập
):
    return db.query(models.Book).all()

# ❌ ADMIN ONLY: Thêm sách
@router.post("/")
def add_book(
    body:  BookSchema  = ...,
    db:    Session     = Depends(get_db),
    admin: models.User = Depends(require_admin)  # require_admin thay vì get_current_user
):
    book = models.Book(**body.model_dump())
    db.add(book)
    db.commit()
    db.refresh(book)
    return book

# ❌ ADMIN ONLY: Xóa sách
@router.delete("/{book_id}")
def delete_book(
    book_id: int,
    db:      Session     = Depends(get_db),
    admin:   models.User = Depends(require_admin)
):
    book = db.query(models.Book).filter(models.Book.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Không tìm thấy sách")
    db.delete(book)
    db.commit()
    return {"message": f"Đã xóa sách id={book_id}"}

# ✅ USER: Mượn sách
@router.post("/{book_id}/borrow")
def borrow_book(
    book_id: int,
    db:      Session     = Depends(get_db),
    user:    models.User = Depends(get_current_user)
):
    book = db.query(models.Book).filter(models.Book.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Không tìm thấy sách")
    if book.quantity < 1:
        raise HTTPException(status_code=400, detail="Sách đã hết")

    # Trừ số lượng trong kho
    book.quantity -= 1

    borrow = models.Borrow(user_id=user.id, book_id=book_id)
    db.add(borrow)
    db.commit()
    return {"message": f"Đã mượn '{book.title}'"}

# ✅ USER: Xem lịch sử mượn của mình
@router.get("/my-borrows")
def my_borrows(
    db:   Session     = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    # filter theo user_id — chỉ thấy của mình
    borrows = db.query(models.Borrow).filter(
        models.Borrow.user_id == user.id
    ).all()
    return borrows

# ❌ ADMIN ONLY: Xem tất cả lịch sử mượn
@router.get("/all-borrows")
def all_borrows(
    db:    Session     = Depends(get_db),
    admin: models.User = Depends(require_admin)
):
    return db.query(models.Borrow).all()