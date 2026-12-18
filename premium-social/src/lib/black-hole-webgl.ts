import {
  frameBlackHole,
  GAS_SIZE,
  getGasPixels,
  getLensPixels,
  LENS,
  makeStarPixels,
  SHADOW_RADIUS,
  STAR_SIZE,
} from "./black-hole-lensing";

export interface BlackHoleRenderer {
  software?: boolean;
  resize: (width: number, height: number, resolution: number) => void;
  draw: (seconds: number) => void;
  dispose: () => void;
}

const vertex = `
attribute vec2 aPosition;
void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }
`;

const fragment = `
precision highp float;
uniform vec2 uSize;
uniform vec2 uCenter;
uniform vec2 uRoll;
uniform vec2 uTilt;
uniform float uUnit;
uniform float uTime;
uniform sampler2D uLens;
uniform sampler2D uGas;
uniform sampler2D uStars;

const float PI = 3.141592654;
const float TAU = 6.283185307;
const float SHADOW = ${SHADOW_RADIUS.toFixed(8)};
const float MAX_ANGLE = ${LENS.angle.toFixed(8)};

float decode(vec2 rg) { return dot(rg, vec2(65280.0, 255.0) / 65535.0); }

float lookupX(float impact) {
  float d = impact - SHADOW;
  float x = sign(d) * log(1.0 + abs(d) / ${LENS.curve});
  float u = (x + ${LENS.min.toFixed(8)}) / ${(LENS.min + LENS.max).toFixed(8)};
  return (clamp(u, 0.0, 1.0) * ${LENS.width - 1}.0 + 0.5) / ${LENS.width}.0;
}

float inverseRadius(float x, float angle) {
  float y = (1.5 + angle * (${LENS.height - 2}.0 / MAX_ANGLE)) / ${LENS.height}.0;
  return 0.5 * decode(texture2D(uLens, vec2(x, y)).rg);
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec4 disk(float lut, float angle, vec2 side) {
  float u = inverseRadius(lut, angle);
  if (u < 0.034 || u > 0.171) return vec4(0.0);

  float r = 1.0 / u;
  vec3 point = vec3(side * sin(angle), cos(angle));
  float turn = atan(dot(point.yz, vec2(-uTilt.x, uTilt.y)), point.x) / TAU;
  float radial = log(r / 6.0);
  // The inner lanes rotate faster; periodic coordinates keep every filament seamless.
  float spin = uTime * 0.49 * pow(7.0 * u, 1.5) / TAU;
  float flow = turn - spin;
  float broad = texture2D(uGas, vec2(flow + radial * 0.46, radial * 0.76)).r;
  vec2 thread = texture2D(uGas, vec2(flow + radial * 0.89, radial * 1.35 + (broad - 0.5) * 0.024)).gb;
  float eddies = texture2D(uGas, vec2(flow + radial * 0.22, radial * 0.37 + broad * 0.049)).r;
  float lanes = 0.67 + 0.33 * cos(radial * 174.0 + TAU * flow * 3.0 + 4.8 * broad);
  float filament = pow(max(0.02, 0.42 * broad + 0.43 * thread.x + 0.15 * thread.y), 1.55);
  float stream = (0.20 + 1.65 * filament) * (0.64 + 0.36 * lanes)
               * mix(0.57, 1.55, smoothstep(0.14, 0.88, eddies));

  float edge = smoothstep(5.86, 6.8, r) * (1.0 - smoothstep(17.0, 29.4, r));
  float heat = exp(-0.148 * (r - 6.0));
  float approach = point.x * sqrt(6.0 * u);
  float boost = pow(1.0 / (1.0 - 0.31 * approach), 2.85);
  float shift = clamp(0.76 * sqrt(heat) + 0.27 * approach, 0.0, 1.0);
  vec3 tint = mix(vec3(0.78, 0.174, 0.038), vec3(1.32, 0.77, 0.37), shift);
  tint = mix(tint, vec3(1.38, 1.11, 0.79), pow(shift, 3.0) * 0.76);
  float radiation = 0.97 * edge * pow(heat, 1.42) * boost * stream;

  // A sparse population of hot knots advected with the gas.
  vec2 grit = vec2(flow * 211.0, r * 7.2);
  vec2 cell = vec2(mod(floor(grit.x), 211.0), floor(grit.y));
  float fleck = step(0.96, hash(cell + 24.7));
  vec2 spot = (fract(grit) - vec2(0.5, 0.28 + 0.43 * hash(cell + 3.8))) * vec2(3.6, 6.4);
  radiation += 0.24 * fleck * exp(-4.2 * dot(spot, spot)) * sqrt(heat) * edge * boost;

  return vec4(tint * radiation, edge * mix(0.38, 0.89, heat) * (0.63 + 0.37 * broad));
}

void main() {
  vec2 screen = (gl_FragCoord.xy - uCenter * uSize) / uUnit;
  vec2 p = vec2(dot(screen, vec2(uRoll.x, uRoll.y)), dot(screen, vec2(-uRoll.y, uRoll.x)));
  float b = length(p);
  float pixel = 1.0 / uUnit;
  vec2 side = p / max(0.001, b);
  bool hasDisk = b < 32.0 && abs(p.y) < 13.6;
  float lut = b < 25.0 || hasDisk ? lookupX(b) : 0.5;
  float visible = smoothstep(SHADOW - pixel * 0.6, SHADOW + pixel * 0.7, b);
  float bend = 0.0;
  if (visible > 0.0 && b < 25.0) {
    bend = (decode(texture2D(uLens, vec2(lut, 0.5 / ${LENS.height}.0)).rg) * MAX_ANGLE - PI);
    bend *= 1.0 - smoothstep(19.0, 25.0, b);
  }

  vec2 starField = p - side * sin(bend) * 11.0;
  vec3 sky = vec3(0.00050, 0.00063, 0.00091);
  if (visible > 0.0) {
    float diffusion = smoothstep(SHADOW + 0.06, SHADOW + 1.35, b);
    sky += texture2D(uStars, starField * 0.0205 + vec2(0.138, 0.304)).rgb * 0.50 * mix(0.12, 1.0, diffusion);
  }
  vec3 color = sky * visible;
  if (hasDisk) {
    // In the 3D ray plane the tilted disk is crossed at angle a, a+pi, ... .
    // The first image spans the foreground; the next wraps around the shadow.
    float a = atan(uTilt.x, -side.y * uTilt.y);
    vec4 nearDisk = disk(lut, a, side);
    vec4 farDisk = disk(lut, a + PI, side);
    vec4 innerImage = vec4(0.0);
    if (abs(b - SHADOW) < 0.19) innerImage = disk(lut, a + TAU, side);
    vec3 withDisk = nearDisk.rgb + (1.0 - nearDisk.a) * (0.82 * farDisk.rgb
          + (1.0 - farDisk.a) * (0.68 * innerImage.rgb + color * (1.0 - innerImage.a)));
    color = mix(withDisk, color, smoothstep(10.8, 13.6, abs(p.y)));

    // Small, local bloom lobes keep the plasma from looking like a hard line.
    float corona = exp(-abs(b - 5.55) * 2.85) * (0.33 + 0.67 * smoothstep(-0.9, 0.75, side.y));
    float mist = exp(-abs(p.y + 0.64 + 0.022 * abs(p.x)) / (1.22 + 0.071 * abs(p.x)))
               * exp(-abs(p.x) * 0.118) * (0.60 + 0.40 * side.x);
    float softEdge = smoothstep(SHADOW - 0.22, SHADOW + 0.07, b);
    color += vec3(0.095, 0.033, 0.009) * (corona * 0.57 + mist * 0.39) * softEdge;
    color += vec3(0.052, 0.020, 0.008) * mist * (0.31 * nearDisk.a);
  }

  vec2 vignette = (gl_FragCoord.xy / uSize - 0.5) * vec2(0.88, 1.0);
  color *= 1.0 - 0.42 * dot(vignette, vignette);
  vec3 film = sqrt(1.28 * color / (1.0 + 1.17 * color));
  film += (hash(gl_FragCoord.xy) - 0.5) * 0.0055;
  gl_FragColor = vec4(max(film, 0.0), 1.0);
}
`;

export function createWebGLBlackHole(canvas: HTMLCanvasElement): BlackHoleRenderer | null {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
  });
  if (!gl || !gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision) return null;
  const rendererInfo = gl.getExtension("WEBGL_debug_renderer_info");
  const rendererName = rendererInfo ? gl.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL) : "";
  const software = /swiftshader|llvmpipe|softpipe|software/i.test(String(rendererName));

  const shaders: WebGLShader[] = [];
  const textures: WebGLTexture[] = [];
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const dispose = () => {
    shaders.forEach((shader) => gl.deleteShader(shader));
    textures.forEach((texture) => gl.deleteTexture(texture));
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  };

  const compile = (kind: number, code: string) => {
    const shader = gl.createShader(kind);
    if (!shader) throw new Error("Cannot allocate black hole shader");
    shaders.push(shader);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) || "Black hole shader failed to compile");
    }
    return shader;
  };

  const upload = (index: number, width: number, height: number, bytes: Uint8Array<ArrayBuffer>, wrap: number) => {
    const texture = gl.createTexture();
    if (!texture) throw new Error("Cannot allocate black hole texture");
    textures.push(texture);
    gl.activeTexture(gl.TEXTURE0 + index);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
  };

  try {
    if (!program || !buffer) throw new Error("Cannot allocate black hole program");
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Cannot link black hole program");
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    upload(0, LENS.width, LENS.height, getLensPixels(), gl.CLAMP_TO_EDGE);
    upload(1, GAS_SIZE, GAS_SIZE, getGasPixels(), gl.REPEAT);
    upload(2, STAR_SIZE, STAR_SIZE, makeStarPixels(), gl.REPEAT);
    gl.uniform1i(gl.getUniformLocation(program, "uLens"), 0);
    gl.uniform1i(gl.getUniformLocation(program, "uGas"), 1);
    gl.uniform1i(gl.getUniformLocation(program, "uStars"), 2);
    if (gl.getError() !== gl.NO_ERROR) throw new Error("Cannot initialize black hole textures");
  } catch (error) {
    if (import.meta.env.DEV) console.warn("Using the lightweight black hole background:", error);
    dispose();
    return null;
  }

  const size = gl.getUniformLocation(program, "uSize");
  const center = gl.getUniformLocation(program, "uCenter");
  const unit = gl.getUniformLocation(program, "uUnit");
  const rotation = gl.getUniformLocation(program, "uRoll");
  const inclination = gl.getUniformLocation(program, "uTilt");
  const time = gl.getUniformLocation(program, "uTime");
  let framing = frameBlackHole(1, 1);

  return {
    software,
    resize(width, height, resolution) {
      const w = Math.max(1, Math.round(width * resolution));
      const h = Math.max(1, Math.round(height * resolution));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      framing = frameBlackHole(width, height);
      gl.viewport(0, 0, w, h);
      gl.uniform2f(size, w, h);
      gl.uniform2f(center, framing.x / width, 1 - framing.y / height);
      gl.uniform1f(unit, (framing.radius * h) / (height * SHADOW_RADIUS));
    },
    draw(seconds) {
      const roll = framing.roll + 0.009 * Math.sin(seconds * 0.11);
      const tilt = framing.tilt + 0.012 * Math.sin(seconds * 0.082);
      gl.uniform2f(rotation, Math.cos(roll), Math.sin(roll));
      gl.uniform2f(inclination, Math.sin(tilt), Math.cos(tilt));
      gl.uniform1f(time, seconds);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose,
  };
}