#!/usr/bin/env bash
# Deploy n8n with Docker Compose in /opt/n8n. Expects docker-compose.yml already in /opt/n8n.
set -euo pipefail
cd /opt/n8n

# Create .env once; never overwrite (the encryption key must stay stable).
if [ ! -f .env ]; then
  umask 077
  cat > .env <<EOF
N8N_HOST=192.168.1.13
WEBHOOK_URL=http://192.168.1.13:5678/
TZ=America/Chicago
N8N_ENCRYPTION_KEY=$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')
EOF
  echo ".env created (mode 600)"
else
  echo ".env already exists; leaving it untouched"
fi

docker compose pull
docker compose up -d

# Wait for n8n to answer
for i in $(seq 1 30); do
  if curl -fsS -o /dev/null http://127.0.0.1:5678/healthz; then echo "n8n healthy after ~$((i*2))s"; break; fi
  sleep 2
done

docker compose ps
docker exec n8n n8n --version
docker inspect -f 'restart={{.HostConfig.RestartPolicy.Name}}' n8n
docker volume inspect n8n_n8n_data -f 'volume={{.Name}} at {{.Mountpoint}}'
