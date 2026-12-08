const startedAt = Date.now();

const counters = {
  requests_total: 0,
  requests_by_status: {},
  listings_created: 0,
  responses_created: 0,
  reports_created: 0,
  sse_clients: 0,
  rate_limited: 0,
};

function inc(name, by = 1) {
  if (Object.prototype.hasOwnProperty.call(counters, name) && typeof counters[name] === 'number') {
    counters[name] += by;
  }
}

function incStatus(statusCode) {
  const key = String(statusCode);
  counters.requests_by_status[key] = (counters.requests_by_status[key] || 0) + 1;
}

function setSseClients(n) {
  counters.sse_clients = Math.max(0, Number(n) || 0);
}

function snapshot() {
  return {
    ok: true,
    uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
    requests_total: counters.requests_total,
    requests_by_status: { ...counters.requests_by_status },
    listings_created: counters.listings_created,
    responses_created: counters.responses_created,
    reports_created: counters.reports_created,
    sse_clients: counters.sse_clients,
    rate_limited: counters.rate_limited,
  };
}

module.exports = { inc, incStatus, setSseClients, snapshot, startedAt };