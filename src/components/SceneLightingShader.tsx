import React, { useEffect, useRef } from 'react';

interface SceneLightingShaderProps {
  uvActive: boolean;
}

const VERTEX_SHADER_SRC = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER_SRC = `
  precision mediump float;
  varying vec2 v_uv;
  uniform vec2 u_resolution;
  uniform vec2 u_pointer;
  uniform float u_time;
  uniform float u_uvMix;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 aspect = vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
    vec2 uv = v_uv;
    vec2 p = (uv - 0.5) * aspect;

    // Warm afternoon diagonal window light sweeping across entire mat
    vec2 lightDir = normalize(vec2(-0.72, 0.68));
    float sunSweep = clamp(dot(p, lightDir) * 0.68 + 0.58, 0.0, 1.0);
    float centerLift = exp(-dot(p, p) * 0.95);

    // Subtle organic drifting tree-canopy dappled sunlight & leaves
    float t = u_time * 0.09;
    float canopy1 = fbm(uv * vec2(3.6, 2.8) + vec2(t, -t * 0.6));
    float canopy2 = fbm(uv * vec2(6.4, 5.1) - vec2(t * 0.45, t * 0.35));
    float foliageLight = smoothstep(0.32, 0.74, canopy1 * 0.7 + canopy2 * 0.3);

    // Interactive warm studio desk lamp following pointer smoothly
    vec2 ptrDelta = (uv - u_pointer) * aspect;
    float ptrLamp = exp(-dot(ptrDelta, ptrDelta) * 3.8);

    // Corner studio bounce light so background edges stay crisply illuminated
    float perimeterBounce = 0.24 + 0.26 * sunSweep;

    // Daytime studio sunlit emerald palette
    vec3 shadowEmerald = vec3(0.11, 0.34, 0.21);
    vec3 litEmerald = vec3(0.24, 0.58, 0.39);
    vec3 sunGold = vec3(0.76, 0.88, 0.62);

    float illumination = clamp(
      perimeterBounce +
      centerLift * 0.36 +
      foliageLight * 0.34 +
      ptrLamp * 0.22,
      0.0,
      1.0
    );

    vec3 dayColor = mix(shadowEmerald, litEmerald, smoothstep(0.12, 0.75, illumination));
    dayColor += sunGold * smoothstep(0.62, 1.0, foliageLight * sunSweep + ptrLamp * 0.4) * 0.22;

    // Subtle warm sunbeam shafts across top-left and center-right
    float shaft = smoothstep(0.25, 0.85, sin((uv.x * 3.8 - uv.y * 2.6) + 0.9) * 0.5 + 0.5);
    dayColor += vec3(0.95, 0.92, 0.72) * shaft * foliageLight * 0.075;

    // UV inspection studio blacklight shift
    vec3 uvBase = vec3(0.06, 0.14, 0.22);
    vec3 uvGlow = vec3(0.16, 0.48, 0.78);
    vec3 uvColor = mix(uvBase, uvGlow, clamp(centerLift * 0.5 + ptrLamp * 0.65 + foliageLight * 0.2, 0.0, 1.0));

    vec3 finalColor = mix(dayColor, uvColor, u_uvMix);
    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export const SceneLightingShader: React.FC<SceneLightingShaderProps> = ({ uvActive }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const uvTargetRef = useRef(uvActive ? 1 : 0);
  const pointerTargetRef = useRef({ x: 0.42, y: 0.62 });

  uvTargetRef.current = uvActive ? 1 : 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });
    if (!gl) return;

    const vert = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vert || !frag) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'u_resolution');
    const uPtr = gl.getUniformLocation(program, 'u_pointer');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uUvMix = gl.getUniformLocation(program, 'u_uvMix');

    const resize = () => {
      // Soft half-res render gives velvety studio light & <0.3ms GPU frame cost
      const w = Math.max(320, Math.min(720, Math.round(window.innerWidth * 0.5)));
      const h = Math.max(200, Math.min(440, Math.round(window.innerHeight * 0.5)));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    resize();

    const onPointerMove = (e: PointerEvent) => {
      pointerTargetRef.current.x = e.clientX / Math.max(window.innerWidth, 1);
      pointerTargetRef.current.y = 1 - e.clientY / Math.max(window.innerHeight, 1);
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pointerSmooth = { x: 0.42, y: 0.62 };
    let uvSmooth = uvTargetRef.current;
    let rafId = 0;
    const startMs = performance.now();

    const drawFrame = (now: number) => {
      pointerSmooth.x += (pointerTargetRef.current.x - pointerSmooth.x) * 0.06;
      pointerSmooth.y += (pointerTargetRef.current.y - pointerSmooth.y) * 0.06;
      uvSmooth += (uvTargetRef.current - uvSmooth) * 0.08;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uPtr, pointerSmooth.x, pointerSmooth.y);
      gl.uniform1f(uTime, prefersReduced ? 4.2 : (now - startMs) * 0.001);
      gl.uniform1f(uUvMix, uvSmooth);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
};
