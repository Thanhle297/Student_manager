# Giai đoạn 1: build bằng Vite
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Để trống VITE_API_BASE_URL: trình duyệt gọi "/api" và nginx chuyển tiếp sang backend.
RUN npm run build

# Giai đoạn 2: phục vụ file tĩnh bằng nginx
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
