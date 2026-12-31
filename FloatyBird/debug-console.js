// forward console output to the parent page; nothing is drawn inside the game
(function () {
  if (!window.parent || window.parent === window) return;

  function format(value) {
    if (typeof value === 'string') return value;
    if (value instanceof Error) return value.stack || String(value);
    try { return JSON.stringify(value); } catch (e) { return String(value); }
  }

  function send(level, args) {
    try {
      window.parent.postMessage(
        { type: 'debug-log', level: level, text: args.map(format).join(' ') },
        location.origin
      );
    } catch (e) { /* parent not reachable */ }
  }

  ['log', 'info', 'warn', 'error'].forEach(function (level) {
    const original = console[level].bind(console);
    console[level] = function () {
      original.apply(null, arguments);
      send(level, Array.prototype.slice.call(arguments));
    };
  });

  window.addEventListener('error', function (event) {
    send('error', [event.message]);
  });
  window.addEventListener('unhandledrejection', function (event) {
    send('error', ['unhandled rejection: ' + format(event.reason)]);
  });
})();