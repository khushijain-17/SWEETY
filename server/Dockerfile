FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
EXPOSE 4000
# Creates the tables (safe to repeat), then starts the API.
CMD ["sh", "-c", "node src/db/setup.js && node src/server.js"]
