# syntax=docker/dockerfile:1
# Build context: apps/rooms/
#
# The room server: signaling only, a WebSocket at /rooms/ws. No state on disk; a restart drops
# every room and the pages reconnect and rejoin.

FROM node:22-bookworm-slim

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001

COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY log.mjs rooms.mjs attach.mjs server.mjs ./

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
	CMD node -e "fetch('http://127.0.0.1:3001/rooms/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.mjs"]
