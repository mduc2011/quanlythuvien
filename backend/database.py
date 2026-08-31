from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from dotenv import load_dotenv
import os

load_dotenv()

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    f"postgresql://{os.getenv('DB_USER', 'postgres')}:{os.getenv('DB_PASSWORD', 'mypassword')}@{os.getenv('DB_HOST', 'localhost')}:{os.getenv('DB_PORT', '5432')}/{os.getenv('DB_NAME', 'thuvien_db')}"
)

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
