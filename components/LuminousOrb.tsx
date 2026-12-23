"use client";

import { useEffect, useRef } from "react";

export type AgentState = "idle" | "listening" | "retrieving" | "responding";

interface LuminousOrbProps {
  state: AgentState;
  size?: number;
  showWaves?: boolean;
  className?: string;
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 v_uv;
  uniform float u_time;
  uniform float u_energy;
  uniform float u_speed;

  // Hash & 3D noise for volumetric plasma filaments inside the glass orb
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec3(1.7, 9.2, 3.1);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = v_uv * 2.0 - 1.0;
    float r = length(uv);

    // Outer soft aura beyond the sphere
    if (r > 1.0) {
      float halo = exp(-(r - 1.0) * 5.2) * (0.28 + 0.22 * u_energy);
      vec3 haloCol = mix(vec3(0.15, 0.58, 0.98), vec3(0.75, 0.35, 0.95), 0.5 + 0.5 * sin(uv.x * 2.0 + u_time));
      gl_FragColor = vec4(haloCol * halo, halo * 0.7);
      return;
    }

    // 3D sphere normal
    float z = sqrt(max(0.0, 1.0 - r * r));
    vec3 normal = normalize(vec3(uv, z));

    // Rotating internal coordinate space
    float t = u_time * u_speed;
    float c1 = cos(t * 0.55);
    float s1 = sin(t * 0.55);
    mat2 rot = mat2(c1, -s1, s1, c1);

    vec3 p = normal * 1.95;
    p.xz = rot * p.xz;
    p.xy = mat2(cos(t * 0.35), -sin(t * 0.35), sin(t * 0.35), cos(t * 0.35)) * p.xy;

    // Domain-warped plasma filaments
    vec3 q = vec3(
      fbm(p + vec3(0.0, t * 0.3, 0.0)),
      fbm(p + vec3(5.2, 1.3, t * 0.25)),
      fbm(p + vec3(2.1, t * 0.2, 4.7))
    );
    float plasma = fbm(p + 2.3 * q);
    float ribbon = smoothstep(0.32, 0.78, plasma);
    float coreFilament = pow(max(0.0, 1.0 - abs(plasma - 0.52) * 5.5), 2.2);

    // Rich palette: deep sapphire core, electric cyan, violet/magenta, warm coral accent
    vec3 deepCore = vec3(0.04, 0.07, 0.20);
    vec3 cyanGlow = vec3(0.16, 0.82, 0.98);
    vec3 violetGlow = vec3(0.56, 0.28, 0.98);
    vec3 coralAccent = vec3(0.96, 0.44, 0.48);

    vec3 col = deepCore;
    col = mix(col, violetGlow, ribbon * (0.65 + 0.25 * u_energy));
    col = mix(col, cyanGlow, smoothstep(0.45, 0.9, q.x) * 0.85);
    col += coralAccent * smoothstep(0.62, 0.95, q.y) * (0.35 + 0.35 * u_energy) * (1.0 - normal.y * 0.5);
    col += vec3(0.85, 0.97, 1.0) * coreFilament * (0.8 + 0.65 * u_energy);

    // Fresnel glass rim light
    float fresnel = pow(1.0 - max(0.0, normal.z), 2.6);
    vec3 rimColor = mix(vec3(0.35, 0.85, 1.0), vec3(0.85, 0.55, 1.0), 0.5 + 0.5 * sin(atan(uv.y, uv.x) * 2.0 + t));
    col += rimColor * fresnel * (0.95 + 0.45 * u_energy);

    // Crisp top-left glass specular highlight
    vec3 lightDir = normalize(vec3(-0.48, 0.62, 0.62));
    vec3 halfVec = normalize(lightDir + vec3(0.0, 0.0, 1.0));
    float spec = pow(max(0.0, dot(normal, halfVec)), 42.0);
    col += vec3(1.0, 0.99, 1.0) * spec * 0.85;

    // Subtle secondary bottom-right caustics reflection
    float caustic = pow(max(0.0, dot(normal, normalize(vec3(0.55, -0.55, 0.45)))), 14.0);
    col += vec3(0.25, 0.78, 1.0) * caustic * 0.4;

    // Smooth anti-aliased sphere edge
    float alpha = smoothstep(1.0, 0.965, r);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function LuminousOrb({
  state,
  size = 168,
  showWaves = true,
  className = "",
}: LuminousOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<AgentState>(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const renderSize = size * 1.45; // extra margin for outer halo
    canvas.width = renderSize * dpr;
    canvas.height = renderSize * dpr;

    const gl =
      canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false }) ||
      canvas.getContext("experimental-webgl", { alpha: true, antialias: true });

    let animId = 0;

    if (gl && gl instanceof WebGLRenderingContext) {
      const compile = (type: number, src: string) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      };

      const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);

      if (vs && fs) {
        const program = gl.createProgram();
        if (program) {
          gl.attachShader(program, vs);
          gl.attachShader(program, fs);
          gl.linkProgram(program);
          gl.useProgram(program);

          const buffer = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
            gl.STATIC_DRAW
          );

          const posLoc = gl.getAttribLocation(program, "a_position");
          gl.enableVertexAttribArray(posLoc);
          gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

          const timeLoc = gl.getUniformLocation(program, "u_time");
          const energyLoc = gl.getUniformLocation(program, "u_energy");
          const speedLoc = gl.getUniformLocation(program, "u_speed");

          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

          let currentEnergy = 0.25;
          let currentSpeed = 0.65;
          let accumTime = 0;
          let lastTime = performance.now();

          const render = (now: number) => {
            const dt = Math.min((now - lastTime) / 1000, 0.05);
            lastTime = now;

            const s = stateRef.current;
            const targetEnergy =
              s === "retrieving" ? 1.0 : s === "responding" ? 0.85 : s === "listening" ? 0.55 : 0.25;
            const targetSpeed =
              s === "retrieving" ? 1.85 : s === "responding" ? 1.35 : s === "listening" ? 0.95 : 0.55;

            currentEnergy += (targetEnergy - currentEnergy) * 0.08;
            currentSpeed += (targetSpeed - currentSpeed) * 0.08;
            accumTime += dt * currentSpeed;

            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.uniform1f(timeLoc, accumTime);
            gl.uniform1f(energyLoc, currentEnergy);
            gl.uniform1f(speedLoc, 1.0);
            gl.drawArrays(gl.TRIANGLES, 0, 6);

            animId = requestAnimationFrame(render);
          };

          animId = requestAnimationFrame(render);
          return () => cancelAnimationFrame(animId);
        }
      }
    }

    // Fallback Canvas 2D renderer if WebGL is unavailable
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let t = 0;
    const drawFallback = () => {
      const s = stateRef.current;
      const speed = s === "retrieving" ? 0.055 : s === "responding" ? 0.04 : 0.02;
      t += speed;

      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const radius = (size * dpr) / 2;

      ctx.clearRect(0, 0, w, h);

      // Outer glow
      const glow = ctx.createRadialGradient(cx, cy, radius * 0.7, cx, cy, radius * 1.45);
      glow.addColorStop(0, "rgba(56, 189, 248, 0.35)");
      glow.addColorStop(0.5, "rgba(139, 92, 246, 0.16)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Sphere base
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      const bg = ctx.createRadialGradient(
        cx - radius * 0.3,
        cy - radius * 0.3,
        radius * 0.1,
        cx,
        cy,
        radius
      );
      bg.addColorStop(0, "#38bdf8");
      bg.addColorStop(0.45, "#4f46e5");
      bg.addColorStop(0.85, "#1e1b4b");
      bg.addColorStop(1, "#090d1f");
      ctx.fillStyle = bg;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      // Swirling plasma arcs
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        const angle = t + i * 1.57;
        const ox = cx + Math.cos(angle) * radius * 0.28;
        const oy = cy + Math.sin(angle * 1.3) * radius * 0.28;
        const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, radius * 0.75);
        g.addColorStop(0, i % 2 === 0 ? "rgba(34, 211, 238, 0.55)" : "rgba(244, 114, 182, 0.42)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      }

      // Specular highlight
      const spec = ctx.createRadialGradient(
        cx - radius * 0.38,
        cy - radius * 0.38,
        0,
        cx - radius * 0.38,
        cy - radius * 0.38,
        radius * 0.45
      );
      spec.addColorStop(0, "rgba(255,255,255,0.75)");
      spec.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = spec;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      ctx.restore();

      // Rim ring
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 1, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(125, 211, 252, 0.6)";
      ctx.lineWidth = 2 * dpr;
      ctx.stroke();

      animId = requestAnimationFrame(drawFallback);
    };

    animId = requestAnimationFrame(drawFallback);
    return () => cancelAnimationFrame(animId);
  }, [size]);

  const isActive = state !== "idle";

  return (
    <div
      className={`relative flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Horizontal aurora soundwave ribbons behind the orb (from reference) */}
      {showWaves && (
        <svg
          viewBox="0 0 420 120"
          className={`pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-700 ${
            isActive ? "w-[270%] opacity-100 scale-y-110" : "w-[235%] opacity-75 scale-y-100"
          }`}
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="orbWaveLeft" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="rgba(244, 114, 182, 0)" />
              <stop offset="40%" stopColor="rgba(251, 146, 60, 0.72)" />
              <stop offset="100%" stopColor="rgba(56, 189, 248, 0.95)" />
            </linearGradient>
            <linearGradient id="orbWaveRight" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="rgba(56, 189, 248, 0.95)" />
              <stop offset="60%" stopColor="rgba(45, 212, 191, 0.7)" />
              <stop offset="100%" stopColor="rgba(45, 212, 191, 0)" />
            </linearGradient>
          </defs>
          <path
            d="M 10 62 Q 65 34, 115 62 T 210 60"
            stroke="url(#orbWaveLeft)"
            strokeWidth={isActive ? "3" : "2.2"}
            className="animate-wave-flow"
          />
          <path
            d="M 210 60 Q 260 86, 315 58 T 410 62"
            stroke="url(#orbWaveRight)"
            strokeWidth={isActive ? "3" : "2.2"}
            className="animate-wave-flow"
          />
        </svg>
      )}

      {/* WebGL 3D Orb Canvas */}
      <canvas
        ref={canvasRef}
        className={`pointer-events-none transition-transform duration-500 ${
          state === "retrieving"
            ? "scale-105"
            : state === "responding"
              ? "scale-[1.03]"
              : state === "listening"
                ? "scale-[1.02]"
                : "scale-100"
        }`}
        style={{
          width: size * 1.45,
          height: size * 1.45,
        }}
      />
    </div>
  );
}
