#!/bin/bash
echo "🚀 Démarrage de Clinique Mahefa..."

# Backend
docker rm -f cabinet-php-test 2>/dev/null
cd ~/Bureau/clinique-mahefa/cabinet-php
docker run --rm -d \
  --name cabinet-php-test \
  -p 8080:4000 \
  --env-file .env \
  -v $(pwd)/data:/app/data \
  cabinet-php:test

sleep 2
curl -s http://localhost:8080/api/health && echo ""

# Frontend
cd ~/Bureau/clinique-mahefa/cabinet
npx vite --host 0.0.0.0
