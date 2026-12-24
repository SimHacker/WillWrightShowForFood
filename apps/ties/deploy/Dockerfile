# syntax=docker/dockerfile:1
# Build context: the image directory build-app.sh --mode node prepares, holding the server
# build it made on this machine (build/) and runtime.package.json, the npm packages the build
# leaves external. Workspace and MicropolisCore packages are bundled into build/ (vite.config.js
# ssr.noExternal), so nothing here needs the monorepo.
#
# The image is the interpreter (auth, /proxy, /view, /api). Articles stay files
# at /data/releases/hyperties/current. Same commit id tags both.

FROM node:22-bookworm-slim

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

COPY runtime.package.json ./package.json
RUN npm install --omit=dev --no-audit --no-fund

COPY build ./build

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
	CMD node -e "fetch('http://127.0.0.1:3000/api/auth/session').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "build"]
