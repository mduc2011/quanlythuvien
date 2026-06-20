from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from jose import JWTError, jwt
from database import get_db
import models
import os

SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret")
ALGORITHM  = "HS256"

# Khai báo scheme: FastAPI sẽ tự đọc header "Authorization: Bearer <token>"
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

# --- Dependency 1: Lấy user từ token ---
def get_current_user(
    token: str = Depends(oauth2_scheme),  # FastAPI tự extract token từ header
    db: Session = Depends(get_db)
):
    # Chuẩn bị sẵn lỗi 401 để dùng nhiều chỗ
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Token không hợp lệ hoặc đã hết hạn",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        # Giải mã JWT — nếu sai secret hoặc hết hạn sẽ ném JWTError
        payload  = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")  # "sub" là key lưu username trong token
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    # Tìm user trong DB theo username
    user = db.query(models.User).filter(models.User.username == username).first()
    if user is None:
        raise credentials_exception

    return user  # trả về object User đầy đủ

# --- Dependency 2: Chỉ cho Admin qua ---
def require_admin(
    current_user: models.User = Depends(get_current_user)
    # require_admin gọi get_current_user bên trong — FastAPI tự xử lý chuỗi này
):
    if current_user.role != models.RoleEnum.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Chỉ admin mới có quyền này"
        )
    return current_user