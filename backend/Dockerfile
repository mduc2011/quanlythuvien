FROM python:3.10-slim

WORKDIR /app

# Cài đặt thư viện hệ thống cần cho PostgreSQL
RUN apt-get update && apt-get install -y \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy và cài đặt dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy toàn bộ code backend vào
COPY . .

EXPOSE 8000

# Chạy app bằng Uvicorn (Dành cho FastAPI)
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]