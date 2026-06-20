from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from passlib.context import CryptContext
from jose import jwt
from datetime import datetime, timedelta
from database import get_db
import models, os

router = APIRouter(prefix="/auth", tags=["Auth"])

pwd_context = CryptContext(schemes=["bcrypt"])
SECRET_KEY  = os.getenv("SECRET_KEY", "dev-secret")
ALGORITHM   = "HS256"

# --- Schema Pydantic ---
class RegisterSchema(BaseModel):
    username: str
    password: str
    # KHÔNG có field role — người dùng không tự chọn được

class LoginSchema(BaseModel):
    username: str
    password: str

# --- Helper tạo token ---
def create_token(username: str, role: str) -> str:
    expire  = datetime.utcnow() + timedelta(minutes=60)
    payload = {
        "sub":  username,   # subject — định danh người dùng
        "role": role,       # gắn role thẳng vào token
        "exp":  expire
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

# --- Register ---
@router.post("/register")
def register(body: RegisterSchema, db: Session = Depends(get_db)):
    # Kiểm tra username đã tồn tại chưa
    existing = db.query(models.User).filter(
        models.User.username == body.username
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Username đã tồn tại")

    hashed = pwd_context.hash(body.password)
    user   = models.User(
        username=body.username,
        password=hashed,
        role="user"   # hardcode — không ai đăng ký được thành admin
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"message": "Đăng ký thành công", "id": user.id}

# --- Login ---
@router.post("/login")
def login(body: LoginSchema, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(
        models.User.username == body.username
    ).first()

    # Kiểm tra user tồn tại VÀ password đúng
    # pwd_context.verify so sánh plain password với hash trong DB
    if not user or not pwd_context.verify(body.password, user.password):
        raise HTTPException(status_code=401, detail="Sai username hoặc password")

    token = create_token(user.username, user.role)
    return {
        "access_token": token,
        "token_type":   "bearer",
        "role":         user.role
    }