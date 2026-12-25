FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY . .
RUN npm run build -- --output-path=dist/docker

FROM nginx:alpine

COPY --from=build /app/dist/docker/browser/ /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY arene-config.js /usr/share/nginx/html/arene-config.js

RUN sed -i 's#</head>#<script src="/arene-config.js"></script></head>#' /usr/share/nginx/html/index.html \
    && chmod 644 /usr/share/nginx/html/arene-config.js \
    && sed -i 's/^worker_processes .*/worker_processes 2;/' /etc/nginx/nginx.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
