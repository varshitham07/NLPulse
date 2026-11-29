# NLPulse hackathon container: root compose context builds the nested application tree.
FROM node:22-alpine AS web
WORKDIR /web
COPY NLPulse/nlpulse/web/package.json ./
RUN npm install --no-audit --no-fund
COPY NLPulse/nlpulse/web/build.mjs ./
COPY NLPulse/nlpulse/web/src ./src
COPY NLPulse/nlpulse/web/public ./public
RUN npm run build

FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1
WORKDIR /srv
COPY NLPulse/nlpulse/backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY NLPulse/nlpulse/backend/app ./app
COPY --from=web /web/dist ./static
RUN useradd --system app && mkdir /data && chown app /data
USER app
EXPOSE 3000
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-3000}"]
