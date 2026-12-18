export function getTimers(ctx) {
  if (ctx.timers && typeof ctx.timers.setInterval === 'function' && typeof ctx.timers.clear === 'function') {
    return ctx.timers;
  }
  return {
    setInterval: (fn, ms) => setInterval(fn, ms),
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clear: (id) => { clearTimeout(id); clearInterval(id); },
  };
}
