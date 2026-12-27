FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

RUN npx playwright install --with-deps chromium

COPY . .

ENV BASE_URL=https://sdetpracticehub.nirmal-thanga.com/
ENV CI=true

CMD ["npm", "test"]
