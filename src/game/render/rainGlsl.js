// Module 13 - GLSL shared by wet surfaces and the ocean: expanding raindrop rings.
export const RAIN_RIPPLE_GLSL = `
float rainHash(vec2 p) { return fract(sin(dot(p, vec2(269.5, 183.3))) * 43758.5453); }
// Surface slope of raindrop rings; every ring stays inside its grid cell, so there are no seams.
vec2 rainRipple(vec2 world, float t) {
  vec2 slope = vec2(0.0);
  for (int i = 0; i < 2; i++) {
    vec2 q = world * (i == 0 ? 2.1 : 3.4) + float(i) * 17.3;
    vec2 cell = floor(q);
    vec2 centre = 0.3 + 0.4 * vec2(rainHash(cell + 1.7), rainHash(cell + 9.2));
    vec2 at = fract(q) - centre;
    float d = max(length(at), 0.0001);
    float phase = fract(t * 1.3 + rainHash(cell));
    float ring = sin(clamp((d - phase * 0.28) * 60.0, -3.14159, 3.14159)) * (1.0 - phase);
    slope += at / d * ring * 0.35;
  }
  return slope;
}
`;
