# Stage 1: Build the Vue.js application
FROM node:24 as build-stage

# Set the working directory
WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy the rest of the application source code
COPY . .

# Build the application for production
RUN npm run build


# The 'dist' directory is now created. The docker-compose file will
# mount this directory directly to the main nginx service.
# No second stage is needed here because we are not running a separate server.