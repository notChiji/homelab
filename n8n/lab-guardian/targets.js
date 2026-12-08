// Lab Guardian: services to watch. One item per service.
// To SIMULATE a failure, point one URL at a closed port (e.g. Homepage -> :3999), save,
// wait for two runs (~10 min) for DOWN, then restore it for RECOVERED.
return [
  { json: { name: 'Proxmox',  url: 'https://192.168.1.10:8006' } },
  { json: { name: 'AdGuard',  url: 'http://192.168.1.11' } },
  { json: { name: 'Homepage', url: 'http://192.168.1.12:3000' } },
];
