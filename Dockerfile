FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY scps scps
COPY webapp webapp
COPY policies.json .
CMD ["python","-m","webapp.server","--data","/data","--port","8080","--no-browser","--large-campus"]
