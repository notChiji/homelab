// Lab Guardian: two-strike evaluation with state kept between runs.
// State lives in workflow static data, which n8n persists only for ACTIVE (scheduled)
// executions. Manual "Test workflow" runs don't save it.
const TOPIC = 'YOUR_PRIVATE_NTFY_TOPIC'; // real topic kept out of the repo: anyone who knows it can read and send alerts
const FAILS_BEFORE_ALERT = 2;

const state = $getWorkflowStaticData('global');
state.svc = state.svc || {};

const targets = $('Targets').all();
const results = $input.all();
let stamp;
try { stamp = $now.toFormat('yyyy-MM-dd HH:mm'); } catch (e) { stamp = new Date().toISOString(); }

const out = [];
results.forEach((item, i) => {
  const p = item.pairedItem;
  const idx = (p && typeof p.item === 'number') ? p.item : i;
  const t = (targets[idx] || targets[i]).json;
  const j = item.json || {};

  const code = j.statusCode;
  // Up = we got an HTTP answer below 500. Timeouts, refused connections and DNS errors arrive
  // as an item with an `error` field (node is set to "continue on error").
  const up = !j.error && typeof code === 'number' && code < 500;
  const errMsg = j.error ? (j.error.message || j.error.description || JSON.stringify(j.error)) : null;
  const reason = up ? `HTTP ${code}` : (errMsg ? String(errMsg).slice(0, 160) : `HTTP ${code ?? 'no response'}`);

  const s = state.svc[t.name] || { fails: 0, down: false };

  if (up) {
    if (s.down) {
      out.push({ json: { event: 'recovered', service: t.name, ntfy: {
        topic: TOPIC,
        title: `RECOVERED: ${t.name}`,
        message: `${t.name} is back up (${reason}) at ${stamp}. Down since ${s.downSince}.`,
        priority: 3,
        tags: ['white_check_mark'],
      } } });
    }
    s.fails = 0;
    s.down = false;
    delete s.downSince;
  } else {
    s.fails += 1;
    if (s.fails >= FAILS_BEFORE_ALERT && !s.down) {
      s.down = true;
      s.downSince = stamp;
      out.push({ json: { event: 'down', service: t.name, ntfy: {
        topic: TOPIC,
        title: `DOWN: ${t.name}`,
        message: `${t.name} (${t.url}) failed ${s.fails} checks in a row. Last error: ${reason}. ${stamp}`,
        priority: 5,
        tags: ['rotating_light'],
      } } });
    }
  }
  s.last = `${stamp} ${reason}`;
  state.svc[t.name] = s;
});

// No events -> no output -> nothing is sent.
return out;
