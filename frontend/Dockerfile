# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Accept build arg for API URL
ARG VITE_API_URL=/api

# Copy package files
COPY frontend/package.json frontend/vite.config.js ./
COPY frontend/index.html ./

# Install dependencies
RUN npm install

# Copy source code
COPY frontend/src ./src

# Set environment variable for build
ENV VITE_API_URL=${VITE_API_URL}

# Build the app
RUN npm run build

# Production stage - serve static files
FROM nginx:alpine

# Copy built files from builder
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]

