# Stage 1: Build the React + Vite production bundle
FROM node:20-alpine AS builder
WORKDIR /build

# Cache npm dependencies before copying source code
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Default to relative /api so Nginx proxies requests to the backend container
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# Stage 2: Serve static files and proxy /api via Nginx
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /build/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -q --spider http://127.0.0.1:80/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
