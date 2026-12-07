/* Silk from React Bits (https://reactbits.dev/backgrounds/silk, MIT): the same fragment shader on a raw WebGL quad
   instead of three.js + @react-three/fiber, plus one addition: a slow orange accent (uAccent) that only lights the
   brightest folds inside a drifting diagonal band. Mounted by PageSilk.tsx. */
"use client";

import { useEffect, useRef } from "react";

export interface SilkProps {
  color?: string;
  accent?: string;
  /** 0–1, how far the accent replaces the base colour on the brightest folds */
  accentStrength?: number;
  speed?: number;
  scale?: number;
  rotation?: number;
  noiseIntensity?: number;
}

const VERT = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `precision highp float;
varying vec2 vUv;
uniform float uTime, uSpeed, uScale, uRotation, uNoiseIntensity, uAccentStrength;
uniform vec3 uColor, uAccent;
const float e = 2.71828182845904523536;
float noise(vec2 c){ vec2 r = e * sin(e * c); return fract(r.x * r.y * (1. + c.x)); }
vec2 rot(vec2 uv, float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c) * uv; }
void main(){
  float rnd = noise(gl_FragCoord.xy);
  vec2 tex = rot(vUv * uScale, uRotation) * uScale;
  float t = uSpeed * uTime;
  tex.y += .03 * sin(8. * tex.x - t);
  float pattern = .6 + .4 * sin(5. * (tex.x + tex.y + cos(3. * tex.x + 5. * tex.y) + .02 * t) + sin(20. * (tex.x + tex.y - .1 * t)));
  vec3 col = uColor * pattern;
  float band = smoothstep(.55, 1., .5 + .5 * sin(1.6 * tex.x - 1.1 * tex.y + .04 * t));
  col = mix(col, uAccent * pattern, smoothstep(.8, 1., pattern) * band * uAccentStrength);
  gl_FragColor = vec4(col - rnd / 15. * uNoiseIntensity, 1.);
}`;

const rgb = (hex: string) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export default function Silk({
  color = "#7B7481",
  accent = "#FF5A1F",
  accentStrength = 0.3,
  speed = 5,
  scale = 1,
  rotation = 0,
  noiseIntensity = 1.5,
}: SilkProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext("webgl", { antialias: false, alpha: false });
    if (!canvas || !gl) return;

    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(prog, name);
    gl.uniform3fv(u("uColor"), rgb(color));
    gl.uniform3fv(u("uAccent"), rgb(accent));
    gl.uniform1f(u("uAccentStrength"), accentStrength);
    gl.uniform1f(u("uSpeed"), speed);
    gl.uniform1f(u("uScale"), scale);
    gl.uniform1f(u("uRotation"), rotation);
    gl.uniform1f(u("uNoiseIntensity"), noiseIntensity);
    const uTime = u("uTime");

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let time = 0;
    let last = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      // same clock as the original: uTime grows by 0.1 per second
      time += Math.min(0.1, (now - last) / 1000) * 0.1;
      last = now;
      gl.uniform1f(uTime, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduce && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };
    const onResize = () => {
      resize();
      if (reduce) start();
    };

    resize();
    start();
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", start);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", start);
      // no loseContext(): Strict Mode remounts on the same canvas and would get the dead context back
      gl.deleteProgram(prog);
    };
  }, [color, accent, accentStrength, speed, scale, rotation, noiseIntensity]);

  return <canvas ref={ref} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />;
}
