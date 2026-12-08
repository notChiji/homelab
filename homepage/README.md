# Homepage — Home Lab Dashboard (Docker)

Deployed: November 2026

## Overview
A single dashboard for every service in my home lab. Homepage runs as a
Docker container inside its own LXC container on Proxmox VE, so this was
also my first hands-on Docker project.

```
OptiPlex (Proxmox VE, 192.168.1.10)
└── CT 101 · homepage       192.168.1.12
    └── Docker Engine
        └── Homepage container  :3000
```

## Setup
| Item | Value |
|---|---|
| Host | Proxmox VE 9 |
| Container | CT 101, Debian 13 LXC, unprivileged |
| Resources | 1 core, 1 GB RAM, 512 MB swap, 8 GB disk |
| Features | `nesting=1`, `keyctl=1` (both required for Docker in an unprivileged LXC) |
| IP | Static 192.168.1.12/24 (outside the DHCP pool) |
| DNS | 192.168.1.11 (AdGuard Home) |
| Docker | Docker Engine + Compose plugin (official Docker apt repo) |
| App | Homepage v2.8.0 on port 3000 |
| Config path | `/opt/homepage/config` |

## Deployment

### 1. Install Docker
Installed Docker Engine and the Compose plugin from Docker's official
Debian repository (not Debian's older `docker.io` package), then verified:
```bash
docker run hello-world
docker compose version
```

### 2. Compose file
`/opt/homepage/compose.yaml`
```yaml
services:
  homepage:
    image: ghcr.io/gethomepage/homepage:latest
    container_name: homepage
    ports:
      - 3000:3000
    volumes:
      - ./config:/app/config
    environment:
      HOMEPAGE_ALLOWED_HOSTS: 192.168.1.12:3000
    restart: unless-stopped
```

| Setting | Why |
|---|---|
| `ports: 3000:3000` | host:container. Traffic to CT 101 on port 3000 goes to Homepage |
| `./config:/app/config` | Config lives on the LXC, so it survives container updates or rebuilds |
| `HOMEPAGE_ALLOWED_HOSTS` | Required. Homepage only answers requests sent to this host |
| `restart: unless-stopped` | Starts again on its own after a reboot |

### 3. Launch
```bash
cd /opt/homepage
docker compose up -d
docker ps
```
Dashboard: `http://192.168.1.12:3000`. It's also reachable remotely through
my Tailscale subnet route.

## Config Files
| File | Controls |
|---|---|
| `services.yaml` | Service tiles and groups |
| `bookmarks.yaml` | Link groups |
| `widgets.yaml` | Top bar (CPU / RAM / disk, search) |
| `settings.yaml` | Title, theme, layout |

## Security Decisions
- **No Docker socket mount.** The official example mounts
  `/var/run/docker.sock`, which gives Homepage control over Docker
  (effectively root, even read-only). I don't need container status
  tiles yet, so I left it out. Least privilege.
- **Unprivileged LXC.** Root inside the container is not root on the
  Proxmox host.

## Monitoring
Homepage is one of the services watched by [Lab Guardian](../n8n/lab-guardian),
which checks it every 5 minutes and pushes an alert to my phone if it goes down.

## Lessons Learned
- Docker inside an unprivileged LXC needs **nesting** and **keyctl**
  turned on. keyctl can only be enabled after the container is created
  (Options → Features).
- A static-IP container never shows up in the router's Connected Devices
  list because it never requests a DHCP lease. A reservation has to be
  added manually using the MAC address from `ip a`.
- On first start, Docker logs `nftables ... No such file or directory`
  at `level=info`. It's harmless: Docker is just trying to clean up
  firewall tables that don't exist yet.
- The resource widget showed **13.5 GiB free RAM** on a 1 GB container.
  A Docker container inside an LXC reads the **host's** memory, not the
  LXC's limit. Disk usage was correct.

## Screenshots
**Homepage container healthy on port 3000; Docker enabled at boot.** The "error locating sandbox" warning is a harmless leftover from the last restart.
<img width="2559" height="1042" alt="Screenshot 2026-12-08 012711" src="https://github.com/user-attachments/assets/e4632fda-4d3a-4a1c-b42a-a0fd9429310a" />
