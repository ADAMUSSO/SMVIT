FROM python:3.12-slim
# OpenCV potrebuje pár systémových knižníc
RUN apt-get update && apt-get install -y --no-install-recommends libglib2.0-0 libgl1 && rm -rf /var/lib/apt/lists/*
WORKDIR /app/backend
COPY backend/requirements.txt backend/requirements-ai.txt ./
ARG WITH_AI=false
RUN pip install --no-cache-dir -r requirements.txt && \
    if [ "$WITH_AI" = "true" ]; then pip install --no-cache-dir -r requirements-ai.txt; fi
COPY backend/ /app/backend/
COPY web/ /app/web/
ENV DATA_DIR=/app/data
EXPOSE 8443
CMD ["python", "app.py"]
