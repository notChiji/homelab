# claude-ops — Always-On Claude Code Box

Deployed: December 8, 2026

## Overview
A small, always-on container that runs [Claude Code](https://claude.com/claude-code),
an AI coding agent that works in the terminal. Because it lives on the lab server
instead of my workstation, I can reach it from anywhere over Tailscale and ask it
to check on or fix the lab, even when my PC is off.

## Setup
| Item | Value |
|---|---|
| Container | CT 103, Debian 12 LXC, unprivileged, starts on boot |
| Resources | 2 cores, 2 GB RAM, 512 MB swap, 8 GB disk |
| Features | `nesting=1` (systemd needs it in unprivileged containers). No `keyctl`, since there's no Docker here |
| IP | Static 192.168.1.14/24 |
| User | `ops`, a normal user with no password and no sudo |
| Login | SSH key only. Root has no password |
| Remote access | Through the Proxmox host's Tailscale subnet route |

```bash
pct create 103 local:vztmpl/debian-12-standard_12.12-1_amd64.tar.zst \
  --hostname claude-ops --unprivileged 1 --features nesting=1 \
  --cores 2 --memory 2048 --swap 512 --rootfs local-lvm:8 \
  --net0 name=eth0,bridge=vmbr0,firewall=1,ip=192.168.1.14/24,gw=192.168.1.1 \
  --ostype debian --onboot 1
pct start 103
```

Claude Code was installed for the `ops` user with the native installer, which
keeps itself updated:
```bash
curl -fsSL https://claude.ai/install.sh | bash
```

## Security Decisions
- **Its own container, not the Proxmox host.** Claude Code can run commands. On the
  host, one mistake could stop or delete every container. In CT 103, the worst case
  is breaking CT 103.
- **Runs as a normal user.** `ops` has no sudo, which limits what any command can do.
  Giving it sudo later would be a deliberate trade-off.
- **No Tailscale inside the container.** The host's subnet route already reaches
  192.168.1.14, so a second Tailscale install would only add attack surface.
- **No secrets in chat.** The Claude login code is entered only in the SSH session.

## Lessons Learned
- **Windows line endings break SSH keys.** PowerShell pipes text with CRLF line
  endings, so `pct create` rejected the public key because of a stray `\r`. Passing
  the key text directly fixed it.
- **Check before you build.** Before creating anything, the build confirmed that
  ID 103 and 192.168.1.14 were free (no ping reply, ARP entry `INCOMPLETE`).
- Nothing was left half-created after the failed attempts, and CT 100–102 were
  never touched.

## Usage
```bash
ssh ops@192.168.1.14   # from anywhere on my tailnet
claude                 # "is my lab up?"
```

## Screenshots
<!-- Proxmox summary for CT 103, `claude --version` over SSH -->
**Remote Control live on CT 103:** Claude Code running as `ops` inside tmux, connected and reachable from the Claude app anywhere. (Environment link redacted.)
<img width="2559" height="1439" alt="Screenshot 2026-12-08 031126" src="https://github.com/user-attachments/assets/ec7fdaa6-af75-45b6-be9a-7cbbfd3a2c30" />
