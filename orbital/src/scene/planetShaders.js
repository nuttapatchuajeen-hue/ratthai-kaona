// Shaders for the three worlds.
// Lengths are in planet radii, directions are in world axes unless marked "body".

/** Single scattering along a ray, with the light path solved by an approximation to the Chapman function. */
const AIR = /* glsl */ `
uniform vec3 uSun;     // towards the star
uniform vec3 uSunCol;
uniform vec3 uGas;     // vertical optical depth of the gas (Rayleigh)
uniform vec3 uDust;    // vertical optical depth of dust and haze (Mie)
uniform float uG;      // how strongly dust throws light forward
uniform float uH;      // scale height
uniform float uTop;    // top of the atmosphere
uniform float uAir;    // 0..1 switch
uniform float uPower;

const float PI = 3.14159265;

float chapman(float X, float h, float c){
  float k = sqrt(X + h);
  if (c >= 0.0) return k / (k * c + 1.0) * exp(-h);
  float x0 = sqrt(max(1.0 - c * c, 0.0)) * (X + h);
  return 2.0 * sqrt(x0) * exp(min(X - x0, 30.0)) - k / (1.0 - k * c) * exp(-h);
}

vec3 sunThroughAir(float c){
  return exp(-(uGas + uDust * 0.55) * uAir * min(chapman(1.0 / uH, 0.0, c), 400.0));
}

void scatter(vec3 ro, vec3 rd, float tEnd, out vec3 L, out vec3 T){
  L = vec3(0.0); T = vec3(1.0);
  float b = dot(ro, rd);
  float disc = b * b - dot(ro, ro) + uTop * uTop;
  if (disc <= 0.0 || uAir < 0.003) return;
  float s = sqrt(disc);
  float t0 = max(-b - s, 0.0);
  float t1 = min(-b + s, tEnd);
  if (t1 <= t0) return;
  float dt = (t1 - t0) / float(STEPS);
  float X = 1.0 / uH;
  vec3 ext = (uGas + uDust) * uAir;
  float od = 0.0;
  vec3 sum = vec3(0.0);
  for (int i = 0; i < STEPS; i++){
    vec3 p = ro + rd * (t0 + (float(i) + 0.5) * dt);
    float r = length(p);
    float h = max(r - 1.0, 0.0) * X;
    float seg = exp(-h) * dt * X;
    od += seg * 0.5;
    sum += exp(-ext * (od + chapman(X, h, dot(p, uSun) / r))) * seg;
    od += seg * 0.5;
  }
  float mu = dot(rd, uSun);
  float pg = 0.0596831 * (1.0 + mu * mu);
  float g2 = uG * uG;
  float pd = 0.0795775 * (1.0 - g2) / pow(max(1.0 + g2 - 2.0 * uG * mu, 1e-3), 1.5);
  L = uSunCol * uPower * sum * (uGas * pg + uDust * pd) * uAir;
  T = exp(-ext * od);
}
`;

export const surfaceVert = /* glsl */ `
varying vec3 vP;
void main(){
  vP = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const surfaceFrag = /* glsl */ `
#define STEPS 10
precision highp float;
varying vec3 vP;
uniform vec3 uCam;       // camera from the planet's centre
uniform mat3 uToBody;
uniform sampler2D tDay;
uniform sampler2D tPack; // r height, g roughness, b cloud
uniform sampler2D tNight;
uniform float uBump;
uniform float uCloud;    // cloud drift, in turns
uniform float uTexel;
uniform float uTime;
uniform float uGrid;     // graticule strength
uniform vec4 uAim;       // body direction of the crosshair, strength
uniform vec2 uAimLL;     // crosshair longitude, latitude in degrees
${AIR}

vec3 lin(vec3 c){ return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }

vec2 mapUV(vec3 q){
  return vec2(atan(-q.z, q.x) / (2.0 * PI) + 0.5, asin(clamp(q.y, -1.0, 1.0)) / PI + 0.5);
}

float height(vec2 uv, vec2 dx, vec2 dy){
#if KIND == 1
  return dot(textureGrad(tDay, uv, dx, dy).rgb, vec3(0.45, 0.4, 0.15));
#else
  return textureGrad(tPack, uv, dx, dy).r;
#endif
}

float cloudAt(vec3 q, vec2 dx, vec2 dy){
  vec2 uv = mapUV(normalize(q));
  uv.x += uCloud;
  return smoothstep(0.10, 0.92, textureGrad(tPack, uv, dx, dy).b);
}

float ruled(float x, float every, float px){
  float d = abs(mod(x + every * 0.5, every) - every * 0.5);
  return 1.0 - smoothstep(px * 0.45, px * 1.35, d);
}

void main(){
  vec3 n = normalize(vP);
  vec3 toP = n - uCam;
  float dist = length(toP);
  vec3 rd = toP / dist;

  vec3 q = uToBody * n;          // body frame from here on
  vec3 S = uToBody * uSun;
  vec3 V = -(uToBody * rd);
  float mu = dot(q, S);
  float nv = max(dot(q, V), 0.0);

  vec2 uv = mapUV(q);
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  dx.x -= floor(dx.x + 0.5);     // the map wraps: keep the seam from blurring
  dy.x -= floor(dy.x + 0.5);

  // relief
  float cl = max(length(q.xz), 0.03);
  vec3 east = vec3(q.z, 0.0, -q.x) / cl;
  vec3 north = vec3(-q.y * q.x / cl, cl, -q.y * q.z / cl);
  float eu = max(max(abs(dx.x), abs(dy.x)), uTexel);
  float ev = max(max(abs(dx.y), abs(dy.y)), uTexel * 2.0);
  float h0 = height(uv, dx, dy);
  float gE = (height(uv + vec2(eu, 0.0), dx, dy) - h0) / (eu * 2.0 * PI * cl);
  float gN = (height(uv + vec2(0.0, ev), dx, dy) - h0) / (ev * PI);
  vec3 slope = gE * east + gN * north;
  slope *= min(1.0, 60.0 / max(length(slope), 1e-4));
  vec3 nb = normalize(q - uBump * slope);

  vec3 albedo = lin(textureGrad(tDay, uv, dx, dy).rgb);
#if KIND == 1
  // the source map is a flat, brown mosaic: bring back some of the contrast seen from orbit
  float l = dot(albedo, vec3(0.35, 0.45, 0.2));
  albedo = pow(max(albedo, 0.0), vec3(1.18)) * vec3(3.05, 1.92, 1.32);
  albedo = mix(vec3(l * 2.0), albedo, 1.12);
#elif KIND == 0
  albedo = pow(max(albedo, 0.0), vec3(1.06)) * vec3(1.26, 1.24, 1.30);
#endif

  vec3 Ts = sunThroughAir(mu);
  vec3 E = uSunCol * uPower;
  float lit = max(dot(nb, S), 0.0) * smoothstep(-0.03, 0.05, mu);
  vec3 sky = (uGas * 1.5 + uDust * 0.35) * uAir * smoothstep(-0.16, 0.42, mu) * 0.42;

  float shade = 0.0, cloud = 0.0, cloudRelief = 0.0;
#if KIND != 1
  float hc = 0.0075;
  cloud = cloudAt(q + V * (hc / max(nv, 0.14)), dx, dy);
  float towardsSun = cloudAt(q + S * (hc * 1.6 / max(mu, 0.16)), dx, dy);
  shade = towardsSun * 0.62 * smoothstep(0.0, 0.12, mu);
  cloudRelief = clamp((cloud - towardsSun) * 0.55, -0.45, 0.4);
#endif

  vec3 col = albedo / PI * E * (Ts * lit * (1.0 - shade) + sky);

#if KIND != 1
  // sunlight on open water
  float water = 1.0 - smoothstep(0.22, 0.55, textureGrad(tPack, uv, dx, dy).g);
  vec3 hv = normalize(S + V);
  float nh = max(dot(normalize(mix(nb, q, 0.85)), hv), 0.0);
  float fres = 0.03 + 0.97 * pow(1.0 - max(dot(hv, V), 0.0), 5.0);
  float glint = (pow(nh, 220.0) * 9.0 + pow(nh, 34.0) * 0.9) * (0.35 + fres * 6.0);
  col += water * glint * 0.055 * E * Ts * smoothstep(0.0, 0.1, mu) * (1.0 - shade);
#endif

  float dark = 1.0 - smoothstep(-0.12, 0.03, mu);
#if KIND == 0
  vec3 lights = lin(textureGrad(tNight, uv, dx, dy).rgb);
  col += pow(lights, vec3(1.15)) * vec3(1.0, 0.74, 0.42) * 5.2 * dark * (1.0 - cloud * 0.72);
  col += albedo * vec3(0.010, 0.016, 0.028) * dark; // starlight and airglow
#elif KIND == 2
  vec3 curtain = textureGrad(tNight, uv + vec2(uTime * 0.0011, 0.0), dx, dy).rgb;
  float beat = 0.72 + 0.28 * sin(uTime * 0.55 + q.y * 21.0 + q.z * 13.0);
  col += lin(curtain) * 1.5 * dark * beat;
  col += albedo * vec3(0.012, 0.018, 0.032) * dark;
#else
  col += albedo * vec3(0.010, 0.010, 0.013) * dark;
#endif

#if KIND != 1
  vec3 cloudCol = vec3(0.90, 0.92, 0.95) / PI * E *
    (Ts * smoothstep(-0.05, 0.85, mu) * (0.92 + cloudRelief) + sky * 1.35 + 0.0006 * dark);
  col = mix(col, cloudCol, cloud * 0.96);
#endif

  vec3 L, T;
  scatter(uCam, rd, dist, L, T);
  col = col * T + L;

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>

  // instrument lines go on last so exposure does not touch them
  float lonD = (uv.x - 0.5) * 360.0, latD = (uv.y - 0.5) * 180.0;
  float pxLon = (abs(dx.x) + abs(dy.x)) * 360.0, pxLat = (abs(dx.y) + abs(dy.y)) * 180.0;
  float g = max(ruled(lonD, 15.0, pxLon) * (1.0 - smoothstep(72.0, 80.0, abs(latD))), ruled(latD, 15.0, pxLat));
  float main15 = max(ruled(lonD, 180.0, pxLon), 1.0 - smoothstep(pxLat * 0.45, pxLat * 1.35, abs(latD)));
  float rim = smoothstep(0.0, 0.3, nv);
  float a = (g * 0.13 + main15 * 0.10) * uGrid * rim;

  float dLon = abs(mod(lonD - uAimLL.x + 540.0, 360.0) - 180.0);
  float cross = max(
    (1.0 - smoothstep(pxLon * 0.5, pxLon * 1.6, dLon)),
    (1.0 - smoothstep(pxLat * 0.5, pxLat * 1.6, abs(latD - uAimLL.y))));
  float near = acos(clamp(dot(q, uAim.xyz), -1.0, 1.0));
  float gap = smoothstep(0.018, 0.024, near);
  a = max(a, cross * gap * (0.10 + 0.72 * exp(-near * near * 9.0)) * uAim.w * rim);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.40, 0.92, 1.0), a);
}
`;

export const skyFrag = /* glsl */ `
#define STEPS 14
precision highp float;
varying vec3 vP;
uniform vec3 uCam;
${AIR}
void main(){
  vec3 L, T;
  scatter(uCam, normalize(vP - uCam), 1e4, L, T);
  gl_FragColor = vec4(L, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  gl_FragColor.a = clamp(1.0 - dot(T, vec3(0.3333)), 0.0, 1.0);
}
`;

// ───────────────────────── Procedural maps, drawn once on the graphics card when the page loads

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x){ return mod289(((x * 34.0) + 1.0) * x); }
float snoise(vec3 v){
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy), i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx, x2 = x0 - i2 + C.yyy, x3 = x0 - 0.5;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  vec4 j = p - 49.0 * floor(p * (1.0 / 49.0));
  vec4 x_ = floor(j * (1.0 / 7.0)), y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * (2.0 / 7.0) + 0.5 / 7.0 - 1.0, y = y_ * (2.0 / 7.0) + 0.5 / 7.0 - 1.0;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy), b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0, s1 = floor(b1) * 2.0 + 1.0, sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy, a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x), p1 = vec3(a0.zw, h.y), p2 = vec3(a1.xy, h.z), p3 = vec3(a1.zw, h.w);
  vec4 norm = 1.79284291400159 - 0.85373472095314 * vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
float fbm(vec3 p, int octaves){
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 8; i++){
    if (i >= octaves) break;
    s += a * snoise(p); p = p * 2.03 + 11.7; a *= 0.5;
  }
  return s;
}
float ridged(vec3 p, int octaves){
  float a = 0.5, s = 0.0, w = 1.0;
  for (int i = 0; i < 8; i++){
    if (i >= octaves) break;
    float r = 1.0 - abs(snoise(p)); r *= r * w; w = clamp(r * 1.6, 0.0, 1.0);
    s += a * r; p = p * 2.07 + 5.3; a *= 0.5;
  }
  return s;
}
const float PI = 3.14159265;
vec3 direction(vec2 uv){
  float lon = (uv.x - 0.5) * 2.0 * PI, lat = (uv.y - 0.5) * PI;
  return vec3(cos(lat) * cos(lon), sin(lat), -cos(lat) * sin(lon));
}
`;

export const bakeVert = /* glsl */ `
in vec3 position;
out vec2 vUv;
void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/**
 * Aubade: a world with one face always to its star.
 * Everything is arranged by distance from the noon point: ocean, then a ring of land in permanent morning, then ice.
 */
export const aubadeFrag = /* glsl */ `
precision highp float;
in vec2 vUv;
layout(location = 0) out vec4 oDay;
layout(location = 1) out vec4 oPack;
layout(location = 2) out vec4 oNight;
${NOISE}
vec3 enc(vec3 c){ return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
mat2 rot(float a){ float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }

void main(){
  vec3 q = direction(vUv);
  float th = degrees(acos(clamp(q.x, -1.0, 1.0)));     // degrees from noon

  vec3 warp = vec3(fbm(q * 1.4 + 4.0, 4), fbm(q * 1.4 + 19.0, 4), fbm(q * 1.4 + 37.0, 4));
  float broad = fbm(q * 1.5 + warp * 0.55 + 3.1, 6);
  float fine = fbm(q * 6.0 + warp + 9.0, 6);
  float peaks = ridged(q * 3.1 + warp * 0.4 + 1.7, 6);
  float e = th + broad * 34.0 + fine * 7.0;

  float land = smoothstep(47.0, 48.6, e);
  float shelf = smoothstep(33.0, 47.5, e);
  float up = clamp((e - 48.0) / 44.0, 0.0, 1.0);
  float h = 0.30 + land * (0.05 + 0.10 * up + peaks * 0.42 + fine * 0.10);

  vec3 sea = mix(vec3(0.006, 0.026, 0.045), vec3(0.020, 0.115, 0.125), shelf * shelf);
  sea = mix(sea, vec3(0.10, 0.27, 0.24), smoothstep(43.5, 47.6, e) * 0.75);

  // plants under a red star would be nearly black: plum lowlands, ochre heights
  float wet = smoothstep(-0.25, 0.4, fbm(q * 2.6 + 51.0, 5) + 0.25 - up * 0.35);
  vec3 low = mix(vec3(0.205, 0.120, 0.075), vec3(0.060, 0.026, 0.050), wet);
  vec3 high = mix(vec3(0.40, 0.235, 0.135), vec3(0.26, 0.165, 0.15), wet);
  vec3 ground = mix(low, high, smoothstep(0.16, 0.62, peaks + fine * 0.3));
  float river = 1.0 - smoothstep(0.0, 0.020, abs(fbm(q * 3.4 + warp * 0.7 + 70.0, 6) + 0.02));
  river *= smoothstep(48.5, 52.0, e) * (1.0 - smoothstep(0.35, 0.55, peaks));
  ground = mix(ground, vec3(0.030, 0.105, 0.125), river * 0.85);

  float iceEdge = 87.0 + fine * 17.0 + broad * 12.0 - peaks * 13.0;
  float ice = smoothstep(iceEdge - 1.6, iceEdge + 2.4, th);
  float cracks = ridged(q * 9.0 + warp * 1.4, 5);
  vec3 frozen = mix(vec3(0.50, 0.64, 0.76), vec3(0.80, 0.86, 0.90), smoothstep(0.15, 0.55, cracks + fine * 0.25));
  h = mix(h, 0.42 + cracks * 0.16 + broad * 0.05, ice);

  vec3 day = mix(sea, ground, land);
  day = mix(day, frozen, ice);

  // the storm that never moves: arms wind in towards the noon point
  vec3 c = q;
  c.yz = rot(5.2 * exp(-th / 21.0) + 0.6) * c.yz;
  vec3 cw = vec3(fbm(c * 2.2 + 80.0, 4), fbm(c * 2.2 + 91.0, 4), 0.0);
  float arms = fbm(vec3(c.x * 5.2, c.yz * 3.0) + cw * 1.1, 7);
  float storm = smoothstep(3.0, 6.5, th) * (1.0 - smoothstep(26.0, 60.0, th));
  float deck = smoothstep(-0.18, 0.52, arms + storm * 0.62 - 0.26);
  float wisps = smoothstep(0.10, 0.62, fbm(vec3(q.x * 2.0, q.yz * 5.5) + cw * 1.7 + 30.0, 6) + 0.10);
  float cloud = max(deck * (0.25 + 0.75 * storm), wisps * 0.62 * (1.0 - smoothstep(92.0, 125.0, th)) * smoothstep(30.0, 60.0, th));

  // auroras in a broken oval around the far pole
  vec3 pole = normalize(vec3(-0.86, 0.42, 0.28));
  float ap = degrees(acos(clamp(dot(q, pole), -1.0, 1.0)));
  float wob = fbm(q * 3.0 + 120.0, 4) * 13.0;
  float oval = exp(-pow((ap - 31.0 - wob) / 2.4, 2.0)) + 0.45 * exp(-pow((ap - 39.0 - wob * 1.3) / 1.5, 2.0));
  oval *= smoothstep(-0.25, 0.45, fbm(q * 5.0 + 140.0, 4)) ;
  vec3 glow = mix(vec3(0.06, 0.62, 0.42), vec3(0.34, 0.16, 0.62), smoothstep(30.0, 38.0, ap - wob * 0.6));

  oDay = vec4(enc(day), 1.0);
  oPack = vec4(h, mix(mix(0.05, 0.9, land), 0.62, ice), cloud, 1.0);
  oNight = vec4(enc(glow * oval * 0.55), 1.0);
}
`;

/** The Milky Way seen from inside: a bulge, a disc and the dust in front of it. */
export const galaxyFrag = /* glsl */ `
precision highp float;
in vec2 vUv;
out vec4 oCol;
${NOISE}
void main(){
  vec3 q = direction(vUv);
  float b = asin(clamp(q.y, -1.0, 1.0));           // distance from the plane
  float centre = acos(clamp(q.x, -1.0, 1.0));      // distance from the core
  float w = 0.13 + 0.10 * exp(-centre * 1.6);
  float disc = exp(-pow(abs(b) / w, 1.35));
  float bulge = exp(-(centre * centre) * 2.6 - b * b * 11.0);
  float clumps = 0.55 + 0.75 * fbm(q * 5.0 + 7.0, 6);
  float dust = smoothstep(-0.12, 0.42, fbm(vec3(q.x * 3.2, q.y * 11.0, q.z * 3.2) + 21.0, 7) + 0.34 * exp(-pow(b / 0.052, 2.0)));
  float glow = (disc * 0.55 * clumps + bulge * 0.95) * (1.0 - 0.80 * dust * smoothstep(0.42, 0.0, abs(b)));
  vec3 col = mix(vec3(0.46, 0.60, 0.90), vec3(0.86, 0.80, 0.80), clamp(bulge * 1.4 + 0.08, 0.0, 1.0));
  oCol = vec4(col * max(glow, 0.0), 1.0);
}
`;
