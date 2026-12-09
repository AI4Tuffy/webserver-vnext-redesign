FROM node:24-alpine

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY sql ./sql
COPY assets ./assets
COPY src ./src

RUN mkdir -p /app/uploads/avatars && chown -R node:node /app/uploads

ENV NODE_ENV=production \
    BACKEND_HOST=0.0.0.0 \
    BACKEND_PORT=8080 \
    AUTO_INIT_DB=true \
    UPLOAD_DIR=/app/uploads

USER node
EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:8080/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/index.mjs"]
