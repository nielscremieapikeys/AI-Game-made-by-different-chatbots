// Vehicle and prop meshes of the Bayside game, packed as [u32 headerLength][JSON header][binary].
let buffer = null;
export async function preloadModelPack(url = './assets/bayside/models.bin') {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url} (${response.status})`);
  buffer = await response.arrayBuffer();
}
export function getModelBuffer() {
  if (!buffer) throw new Error('Model pack not preloaded');
  return buffer;
}
