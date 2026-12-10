# syntax=docker/dockerfile:1
FROM php:8.3-cli-alpine

WORKDIR /app

# Copier tout le projet (y compris vendor/ déjà installé)
COPY . .

# Créer le dossier data avec les permissions
RUN mkdir -p /app/data && chmod 777 /app/data

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:4000/api/health || exit 1

CMD ["php", "-S", "0.0.0.0:4000", "-t", "public/"]
