# Stage 1: Build the React application
FROM node:22-alpine AS build
WORKDIR /app

COPY package*.json ./
COPY frontend/package*.json ./frontend/
RUN npm ci --workspace=frontend

COPY frontend ./frontend
COPY scripts/run-tests.mjs ./scripts/
RUN npm --workspace=frontend run build

# Stage 2: Serve the built app with Nginx
FROM nginx:alpine
COPY --from=build /app/frontend/dist /usr/share/nginx/html
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
