const LEVELS = new Set(['info', 'warn', 'error']);

function write(level, msg, fields = {}) {
  if (!LEVELS.has(level)) return;
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    msg,
    ...fields,
  });
  const out = level === 'error' ? process.stderr : process.stdout;
  out.write(`${line}\n`);
}

module.exports = {
  info: (msg, fields) => write('info', msg, fields),
  warn: (msg, fields) => write('warn', msg, fields),
  error: (msg, fields) => write('error', msg, fields),
};