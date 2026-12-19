# ---------- Build ----------
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# ---------- Runtime ----------
FROM nginx:1.27-alpine

# nginx.conf vira template: PORT e BACKEND_URL são trocados ao iniciar.
# Os valores padrão servem para o docker-compose; no Railway, defina
# BACKEND_URL=http://${{backend.RAILWAY_PRIVATE_DOMAIN}}:8080 (PORT vem do Railway).
# NGINX_ENTRYPOINT_LOCAL_RESOLVERS: a imagem lê o DNS de /etc/resolv.conf e o
# expõe como NGINX_LOCAL_RESOLVERS (usado no "resolver" do nginx.conf).
ENV PORT=80 \
    BACKEND_URL=http://backend:8080 \
    NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1
COPY nginx.conf /etc/nginx/templates/default.conf.template

COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
