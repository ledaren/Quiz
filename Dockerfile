# Julquiz: bygger klienten och kör servern (tsx) på Node 24 (node:sqlite).
FROM node:24-slim
WORKDIR /app

# Beroenden först, så att de cachas mellan byggen.
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production PORT=3000 HOST=0.0.0.0 DATA_DIR=/data
EXPOSE 3000
CMD ["npm", "start"]
