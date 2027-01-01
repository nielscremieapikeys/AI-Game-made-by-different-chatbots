const listeners = new Set();

export function subscribeLoading(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function reportLoading(detail) {
  const event = { ...detail };
  for (const listener of listeners) listener(event);
}
