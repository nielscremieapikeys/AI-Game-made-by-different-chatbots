// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three';
var TEXTURES = {
  asphaltNormal: `./assets/bayside/textures/asphaltNormal.jpg`,
  asphaltRoughness: `./assets/bayside/textures/asphaltRoughness.jpg`,
  concreteNormal: `./assets/bayside/textures/concreteNormal.jpg`,
  sidewalkNormal: `./assets/bayside/textures/sidewalkNormal.jpg`,
  stuccoNormal: `./assets/bayside/textures/stuccoNormal.jpg`,
  terrazzo: `./assets/bayside/textures/terrazzo.jpg`,
  walnut: `./assets/bayside/textures/walnut.jpg`,
  marble: `./assets/bayside/textures/marble.jpg`,
  velvet: `./assets/bayside/textures/velvet.jpg`,
};
export function loadTexture(e, t = 1, n = t, r = !1) {
  let i = new TextureLoader().load(TEXTURES[e]);
  return (
    (i.wrapS = i.wrapT = RepeatWrapping),
    i.repeat.set(t, n),
    (i.anisotropy = 8),
    r && (i.colorSpace = SRGBColorSpace),
    i
  );
}
