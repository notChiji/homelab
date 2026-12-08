# 🖥️ homelab

My self-hosted home lab, built to learn networking, Linux, and security hands-on.
Everything runs on one Dell OptiPlex with Proxmox VE, split into small LXC containers
so each service is isolated and easy to rebuild.

## Hardware
| Device | Role |
|---|---|
| Dell OptiPlex 3070 | Proxmox VE 9 hypervisor (`pve.chiji.lab`) |
| TP-Link Archer AX55 (AX3000) | Router, DHCP, address reservations |

## Network Plan
| Range | Purpose |
|---|---|
| 192.168.1.1 | Router |
| 192.168.1.2 – .50 | Static zone (servers) |
| 192.168.1.51 – .253 | DHCP (client devices) |

## Architecture
```
OptiPlex · Proxmox VE (192.168.1.10) · Tailscale subnet router
├── CT 100 · AdGuard Home       192.168.1.11       DNS filtering for the whole network
├── CT 101 · Homepage (Docker)  192.168.1.12:3000  Lab dashboard
├── CT 102 · n8n (Docker)       192.168.1.13:5678  "JARVIS" automation hub
│   └── Lab Guardian workflow   uptime checks → push alerts to my phone
└── CT 103 · claude-ops         192.168.1.14       Claude Code, always-on admin box
```

## Services
| Service | Where | Status | Docs |
|---|---|---|---|
| Proxmox VE | 192.168.1.10:8006 | ✅ Live | — |
| Tailscale (subnet router) | Proxmox host | ✅ Live | — |
| AdGuard Home | CT 100 · 192.168.1.11 | ✅ Live | [adguard-home](./adguard-home) |
| Homepage | CT 101 · 192.168.1.12:3000 | ✅ Live | [homepage](./homepage) |
| n8n ("JARVIS") | CT 102 · 192.168.1.13:5678 | ✅ Live | [n8n](./n8n) |
| Lab Guardian | Workflow on n8n | ✅ Live | [n8n/lab-guardian](./n8n/lab-guardian) |
| claude-ops | CT 103 · 192.168.1.14 | ✅ Live | [claude-ops](./claude-ops) |
| Grafana + Prometheus | — | 🔜 Planned | — |
| Wazuh | — | 🔜 Planned | — |

## Principles
- **Nothing is exposed to the internet.** No router port forwarding. Remote access is only
  through Tailscale, using the Proxmox host as a subnet router for `192.168.1.0/24`.
- **Unprivileged containers everywhere.** Root inside a container is not root on the host.
- **Least privilege.** Services only get the access they need (for example, no Docker socket
  mounts, and Claude Code runs as a normal user).
- **Snapshot before changes.** Existing containers are snapshotted before any new build.
- **Secrets stay out of this repo.** Keys, passwords, and alert topics are kept locally.
