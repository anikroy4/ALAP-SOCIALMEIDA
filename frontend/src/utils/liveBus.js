// Lightweight in-app event bus so any component can react to live Socket.IO events
const bus = new EventTarget();

export function emitLive(type, detail) {
  bus.dispatchEvent(new CustomEvent(type, { detail }));
}

export function onLive(type, handler) {
  const listener = (event) => handler(event.detail);
  bus.addEventListener(type, listener);
  return () => bus.removeEventListener(type, listener);
}
