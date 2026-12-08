# n8n — "JARVIS" Automation Hub (Docker)

Deployed: December 6, 2026

## Overview
JARVIS is my home lab's automation hub: a self-hosted [n8n](https://n8n.io)
instance that runs workflows on a schedule or on demand. Its first job is
[Lab Guardian](./lab-guardian), which watches my services and texts my phone
when one goes down.

The whole build was done with Claude Code on my workstation, over SSH, with
every step written to a setup log. I approved each change and handled the
password and login steps myself.

```
OptiPlex (Proxmox VE, 192.168.1.10)
└── CT 102 · n8n            192.168.1.13
    └── Docker Engine
        └── n8n container  :5678  →  volume n8n_n8n_data (workflows, credentials, SQLite)
```

## Setup
| Item | Value |
|---|---|
| Container | CT 102, Debian 13 LXC, unprivileged, starts on boot |
| Resources | 2 cores, 2 GB RAM, 512 MB swap, 16 GB disk |
| Features | `nesting=1`, `keyctl=1` (Docker in an unprivileged LXC) |
| IP | Static 192.168.1.13/24 |
| Docker | Docker Engine 29 + Compose v5 (official Docker apt repo) |
| App | n8n 3.x, image `docker.n8n.io/n8nio/n8n:latest` |
| Access | `http://192.168.1.13:5678`, LAN and Tailscale only |

## Build Steps
| Step | What | Why |
|---|---|---|
| 0 | Dedicated SSH key (`ed25519`) for automation | The automation shell can't type passwords, and a root password should never be pasted into a chat |
| 1 | Snapshotted CT 100 and CT 101 first | A known-good rollback point before touching the host. LVM-thin snapshots live containers without stopping them |
| 2 | Created CT 102 | Same unprivileged pattern as my other containers |
| 3a | Installed Docker | [`scripts/01-install-docker.sh`](./scripts/01-install-docker.sh) |
| 3b | Deployed n8n | [`scripts/02-deploy-n8n.sh`](./scripts/02-deploy-n8n.sh) + [`docker-compose.yml`](./docker-compose.yml) |
| 4 | Confirmed no internet exposure | No port forwarding; remote access only through the Tailscale subnet route |
| 5 | Created an n8n API key | Lets Claude Code build workflows through the API instead of clicking through the UI |

### Create the container (on the Proxmox host)
```bash
pct create 102 local:vztmpl/debian-13-standard_13.6-1_amd64.tar.zst \
  --hostname n8n --unprivileged 1 --features nesting=1,keyctl=1 \
  --cores 2 --memory 2048 --swap 512 --rootfs local-lvm:16 \
  --net0 name=eth0,bridge=vmbr0,firewall=1,ip=192.168.1.13/24,gw=192.168.1.1 \
  --ostype debian --onboot 1
pct start 102
```

## Configuration
| Setting | Purpose |
|---|---|
| `restart: unless-stopped` | Comes back after crashes and reboots unless stopped on purpose |
| Named volume at `/home/node/.n8n` | Workflows, credentials and the database survive container upgrades |
| `N8N_ENCRYPTION_KEY` (in `.env`, mode 600) | Encrypts saved credentials. Generated once and never overwritten |
| `N8N_SECURE_COOKIE=false` | Required for plain HTTP on the LAN, or the browser rejects the login cookie |
| `TZ` / `GENERIC_TIMEZONE` | `America/Chicago`, so schedules run on local time |

The `.env` file is **not** in this repo. Without the encryption key, saved
credentials can't be decrypted, even from a good backup.

## Security Decisions
- **No port forwarding.** n8n is only reachable on the LAN or over Tailscale.
- **API key stored encrypted.** The n8n API key lives on my workstation, encrypted
  with Windows DPAPI so only my Windows account can read it. It was never printed
  on screen or pasted into a chat, and it expires after 30 days.
- **Dedicated SSH key.** Used only for lab automation, and revocable by deleting one
  line from `authorized_keys`.

## Verification
- `curl http://192.168.1.13:5678/healthz` → `{"status":"ok"}`
- Reboot test: `pct reboot 102`, and n8n came back on its own in about 45 seconds.

## Lessons Learned
- **n8n's Copy buttons don't work over plain HTTP on a LAN IP.** Browsers only allow
  clipboard writes over HTTPS or on `localhost`. Select and press Ctrl+C instead.
- **Windows PowerShell 5.1 mangles JSON.** Its converter breaks n8n's nested
  connection arrays, and body-less POSTs go out as form data, so n8n rejects them
  with "unsupported media type." Sending pre-built JSON fixed both.
- **Snapshots grow over time.** Delete them once a change is confirmed good.

## Operations
```bash
cd /opt/n8n
docker compose ps                             # status
docker compose logs -f --tail=100             # logs
docker compose pull && docker compose up -d   # upgrade (data persists in the volume)
```

## Screenshots
<!-- Workflow list / editor screenshot goes here -->
**n8n running in CT 102:** entered from the Proxmox host with pct enter 102, up 27 hours, port 5678 mapped.
<img width="2559" height="1039" alt="image" src="https://github.com/user-attachments/assets/b89db81d-0ac4-4ff8-80bc-fc03da5c72ca" />
