// capture console output; when embedded in a page forward it to the parent,
// standalone it falls back to an in-page bar
(function () {
  const maxLines = 200;
  const embedded = window.parent && window.parent !== window;

  function format(value) {
    if (typeof value === 'string') return value;
    if (value instanceof Error) return value.stack || String(value);
    try { return JSON.stringify(value); } catch (e) { return String(value); }
  }

  let localBody = null;

  function setupLocalBar() {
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
    localBody = document.createElement('div');
    localBody.id = 'debug-console-body';
    root.appendChild(header);
    root.appendChild(localBody);
    document.body.appendChild(root);

    header.addEventListener('click', function () {
      root.classList.toggle('collapsed');
    });
  }

  function appendLocal(level, text) {
    if (!localBody) setupLocalBar();
    const line = document.createElement('div');
    if (level === 'error') line.className = 'debug-log-error';
    else if (level === 'warn') line.className = 'debug-log-warn';
    line.textContent = text;
    const atBottom = localBody.scrollTop + localBody.clientHeight >= localBody.scrollHeight - 4;
    localBody.appendChild(line);
    while (localBody.childElementCount > maxLines) {
      localBody.removeChild(localBody.firstChild);
    }
    if (atBottom) localBody.scrollTop = localBody.scrollHeight;
  }

  function show(level, args) {
    const text = args.map(format).join(' ');
    if (embedded) {
      try {
        window.parent.postMessage({ type: 'debug-log', level: level, text: text }, location.origin);
      } catch (e) { /* parent not reachable */ }
    } else {
      appendLocal(level, text);
    }
  }

  ['log', 'info', 'warn', 'error'].forEach(function (level) {
    const original = console[level].bind(console);
    console[level] = function () {
      original.apply(null, arguments);
      show(level, Array.prototype.slice.call(arguments));
    };
  });

  window.addEventListener('error', function (event) {
    show('error', [event.message]);
  });
  window.addEventListener('unhandledrejection', function (event) {
    show('error', ['unhandled rejection: ' + format(event.reason)]);
  });
})();