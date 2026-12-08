# Lab Guardian — Uptime Alerts to My Phone

Built: December 7, 2026 · Runs on [n8n](../)

## Overview
Lab Guardian checks my home lab services every 5 minutes. If one fails twice
in a row, my phone gets a push notification. When it comes back, I get a
"recovered" message with how long it was down.

```
Every 5 min → Targets → Check service → Evaluate (2-strike) → Send ntfy → 📱
```

## What It Watches
| Service | URL checked |
|---|---|
| Proxmox | `https://192.168.1.10:8006` (self-signed cert allowed) |
| AdGuard Home | `http://192.168.1.11` |
| Homepage | `http://192.168.1.12:3000` |

## How It Works
| Node | Job |
|---|---|
| Every 5 minutes | Schedule trigger |
| Targets | Code node that lists the services ([`targets.js`](./targets.js)) |
| Check service | HTTP GET with a 10-second timeout. Set to *continue on error*, so a refused connection becomes data instead of crashing the run |
| Evaluate (2-strike) | Code node with the alert logic ([`evaluate.js`](./evaluate.js)) |
| Send ntfy | POSTs the alert to [ntfy.sh](https://ntfy.sh), retrying 3 times |

**"Up"** means the service answered with an HTTP status below 500.
Timeouts, refused connections and DNS errors all count as failures.

**Two-strike rule:** one failed check could just be a blip, so the first
failure stays quiet. The second failure in a row sends **🚨 DOWN**. The first
success after that sends **✅ RECOVERED**. When nothing changes, nothing is
sent, so no news means everything is up.

The failure count is stored in n8n's workflow static data, so it carries over
between runs.

## Test Results
I tested it by pointing Homepage's check at a closed port (`:3999`). Nothing
real was stopped.

| Time | Check | Result |
|---|---|---|
| 01:26 | `ECONNREFUSED 192.168.1.12:3999` | Strike 1, no alert |
| 01:31 | `ECONNREFUSED 192.168.1.12:3999` | 🚨 **DOWN: Homepage** pushed to my phone |
| — | Port switched back to `:3000` | — |
| 01:36 | HTTP 200 | ✅ **RECOVERED: Homepage** pushed to my phone |

`ECONNREFUSED` is a useful clue: the machine answered, but nothing was
listening on that port. The host is up; the service isn't.

## Security Decisions
- **The ntfy topic is private.** ntfy.sh topics are public to anyone who knows the
  name, so the topic works like a password. It uses a random suffix and is kept out
  of this repo (`YOUR_PRIVATE_NTFY_TOPIC` in `evaluate.js`).
- **Alerts contain no secrets.** Only service names and error messages.

## Known Limits
- Lab Guardian runs on CT 102. If CT 102 or the Proxmox host itself goes down,
  it can't report it. Covering that needs an outside watcher, like a heartbeat
  monitor that alerts when n8n stops checking in.
- Manual "Test workflow" runs in the editor don't save the failure count, so the
  two-strike logic can only be tested with real scheduled runs.
- AdGuard is checked through its web panel, not DNS on port 53. A DNS-level check
  is a planned upgrade.

## Next Ideas
- **Lab Status button:** a webhook that runs every check on demand and pushes one summary.
- DNS check for AdGuard.
- Heartbeat monitor for n8n itself.

## Screenshots

**Test alerts on my phone:**

| 🚨 DOWN (01:31) | ✅ RECOVERED (01:36) |
|---|---|
| <img src="./screenshots/down-alert.jpg" alt="DOWN: Homepage push notification" width="400"> | <img src="./screenshots/recovered-alert.jpg" alt="RECOVERED: Homepage push notification" width="400"> |

##Lab Guardian Executions & Editor:**

**Executions tab:** every scheduled run, one every 5 minutes, all successful. <img width="1918" height="925" alt="image" src="https://github.com/user-attachments/assets/bc0feaae-1462-4b80-b560-510fbf1962a3" />
**The workflow:** Every 5 minutes → Targets → Check service → Evaluate (2-strike) → Send ntfy. <img width="1919" height="889" alt="image" src="https://github.com/user-attachments/assets/9adbaaa4-7859-4eb8-b3db-d71d72f8321f" />

<!-- n8n workflow canvas and Executions tab go here -->
