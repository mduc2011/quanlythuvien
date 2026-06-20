from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from dotenv import load_dotenv
import os

load_dotenv()

DATABASE_URL = f"postgresql://postgres:{os.getenv('DB_PASSWORD')}@localhost/thuvien_db"

engine = create_engine(DATABASE_URL)

SessionLocal = sessionmaker(bind=engine)

class Base(DeclarativeBase):
    pass

# Dependency dùng trong FastAPI route
# Mỗi request tạo 1 session riêng, xong thì đóng lại
def get_db():
    db = SessionLocal()
    try:
        yield db       # trả session cho route dùng
    finally:
        db.close()     # dù có lỗi hay không, vẫn đóng session
