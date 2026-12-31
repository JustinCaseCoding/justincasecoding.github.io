// show captured console output in a bar at the bottom of the page
(function () {
  const maxLines = 200;

  const style = document.createElement('style');
  style.textContent = [
    '#debug-console {',
    '  position: fixed; left: 0; right: 0; bottom: 0; z-index: 10000;',
    '  font: 11px/1.4 monospace; color: #d0d0d0;',
    '  background: rgba(0, 0, 0, 0.85); border-top: 1px solid #303030;',
    '  display: flex; flex-direction: column;',
    '}',
    '#debug-console-header {',
    '  padding: 2px 6px; font-weight: bold; color: #9a9a9a;',
    '  cursor: pointer; user-select: none;',
    '}',
    '#debug-console-body {',
    '  max-height: 110px; overflow-y: auto; padding: 0 6px 4px;',
    '  white-space: pre-wrap; word-break: break-word;',
    '}',
    '#debug-console.collapsed #debug-console-body { display: none; }',
    '.debug-log-error { color: #ff7b72; }',
    '.debug-log-warn { color: #e3b341; }',
  ].join('\n');
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.id = 'debug-console';
  const header = document.createElement('div');
  header.id = 'debug-console-header';
  header.textContent = 'console';
  const body = document.createElement('div');
  body.id = 'debug-console-body';
  root.appendChild(header);
  root.appendChild(body);
  document.body.appendChild(root);

  header.addEventListener('click', function () {
    root.classList.toggle('collapsed');
  });

  function format(value) {
    if (typeof value === 'string') return value;
    if (value instanceof Error) return value.stack || String(value);
    try { return JSON.stringify(value); } catch (e) { return String(value); }
  }

  function append(level, args) {
    const line = document.createElement('div');
    if (level === 'error') line.className = 'debug-log-error';
    else if (level === 'warn') line.className = 'debug-log-warn';
    line.textContent = args.map(format).join(' ');
    const atBottom = body.scrollTop + body.clientHeight >= body.scrollHeight - 4;
    body.appendChild(line);
    while (body.childElementCount > maxLines) {
      body.removeChild(body.firstChild);
    }
    if (atBottom) body.scrollTop = body.scrollHeight;
  }

  ['log', 'info', 'warn', 'error'].forEach(function (level) {
    const original = console[level].bind(console);
    console[level] = function () {
      original.apply(null, arguments);
      append(level, Array.prototype.slice.call(arguments));
    };
  });

  window.addEventListener('error', function (event) {
    append('error', [event.message]);
  });
  window.addEventListener('unhandledrejection', function (event) {
    append('error', ['unhandled rejection: ' + format(event.reason)]);
  });
})();