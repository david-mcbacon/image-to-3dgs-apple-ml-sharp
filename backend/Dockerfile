FROM python:3.13-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy pyproject.toml and source code first (needed for -e . in requirements.txt)
COPY pyproject.toml /app/
COPY src/ /app/src/

# Copy requirements and install Python dependencies
COPY backend/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend API code
COPY backend/main.py /app/

# Set environment variables for torch hub cache
ENV TORCH_HOME=/app/.cache/torch

# Create cache directory
RUN mkdir -p /app/.cache/torch/hub/checkpoints

# Expose API port
EXPOSE 8000

# Run the API server with increased limits for large file uploads/downloads
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--limit-max-requests", "1000", "--timeout-keep-alive", "300"]

