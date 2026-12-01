import React, { useEffect, useRef, useState } from 'react';

interface ViceShaderBackgroundProps {
  accentHex?: string;
  className?: string;
}

function hexToRgbVec3(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) {
    return [0.98, 0.8, 0.082]; // #FACC15
  }
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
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
  precision mediump float;
  varying vec2 v_uv;
  uniform float u_time;
  uniform vec2 u_mouse;
  uniform vec2 u_resolution;
  uniform vec3 u_accent;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 1.95 + vec2(1.7, 2.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = v_uv;
    float aspect = u_resolution.x / max(u_resolution.y, 1.0);
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

    vec2 m = (u_mouse - 0.5) * 0.16;
    float t = u_time * 0.12;

    float q = fbm(p * 1.45 + vec2(t, -t * 0.55) + m);
    float r = fbm(p * 1.85 + vec2(q * 1.35, -t * 0.4) - m * 0.7);
    float wave = clamp(fbm(p * 1.15 + r * 0.85), 0.0, 1.0);

    // Brazilian CBF Stadium Floodlight Palette:
    // Obsidian Navy (#060A12) -> Selecao Deep Blue (#002776) -> Canarinho Gold (#FACC15) & Brasil Emerald (#009C3B)
    vec3 obsidian = vec3(0.024, 0.039, 0.071);
    vec3 selecaoNavy = vec3(0.012, 0.11, 0.31);
    vec3 canarinhoGold = u_accent;
    vec3 brasilEmerald = vec3(0.02, 0.61, 0.32);

    float crestGlow = exp(-length((uv - vec2(0.72 + m.x * 0.45, 0.54 - m.y * 0.35)) * vec2(1.15, 1.5)) * 2.2);
    float turfGlow = exp(-length((uv - vec2(0.22 - m.x * 0.25, 0.26)) * vec2(1.1, 1.7)) * 2.3);

    vec3 col = mix(obsidian, selecaoNavy, smoothstep(0.18, 0.88, wave * 0.82 + uv.y * 0.32));
    col = mix(col, canarinhoGold * 0.42, clamp(crestGlow * 0.45 + wave * 0.14 * smoothstep(0.2, 0.9, uv.x), 0.0, 0.55));
    col += canarinhoGold * (crestGlow * 0.22 * (0.65 + 0.45 * r));
    col += brasilEmerald * (turfGlow * 0.26 + wave * 0.08 * (1.0 - uv.y));

    float bottomFade = smoothstep(0.0, 0.34, uv.y);
    float topSoft = smoothstep(1.0, 0.82, uv.y);
    col = mix(obsidian, col, bottomFade * (0.74 + 0.26 * topSoft));

    float grain = (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) * 0.018;
    col += grain;

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

export function ViceShaderBackground({
  accentHex = '#FACC15',
  className = '',
}: ViceShaderBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const accentRef = useRef<[number, number, number]>(hexToRgbVec3(accentHex));
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    accentRef.current = hexToRgbVec3(accentHex);
  }, [accentHex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl =
      canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }) ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    if (!gl) {
      setFallbackMode(true);
      return;
    }

    const compileShader = (type: number, source: string): WebGLShader | null => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      setFallbackMode(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      setFallbackMode(true);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setFallbackMode(true);
      return;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(program, 'u_time');
    const uMouse = gl.getUniformLocation(program, 'u_mouse');
    const uRes = gl.getUniformLocation(program, 'u_resolution');
    const uAccent = gl.getUniformLocation(program, 'u_accent');

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      mouse.tx = (e.clientX - rect.left) / rect.width;
      mouse.ty = 1.0 - (e.clientY - rect.top) / rect.height;
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let rafId = 0;
    const start = performance.now();

    const renderFrame = (now: number) => {
      const elapsed = prefersReducedMotion ? 0 : (now - start) / 1000;
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;

      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform3fv(uAccent, accentRef.current);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  if (fallbackMode) {
    return <div aria-hidden="true" className={`wfcl-dusk-backdrop ${className}`} />;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block w-full h-full pointer-events-none ${className}`}
    />
  );
}
