FROM node:22-slim
WORKDIR /app
RUN apt-get update && apt-get install -y openssl ca-certificates
COPY package*.json ./
RUN npm ci --ignore-scripts
COPY . .
# A placeholder URL: generating the Prisma client does not connect to the database.
RUN DATABASE_URL=postgresql://x:x@localhost:5432/x npx prisma generate --config prisma7.config.ts
RUN npx tsup
EXPOSE 5000
CMD ["npm", "start"]
