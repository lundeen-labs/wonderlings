/**
 * `<LivingPainting>`: one of the world's paintings, brought to life on the GPU (Tyler, 2026-10-17:
 * "the whole screen should be animated, it shouldn't be blurry"). A single WebGL2 fragment shader
 * draws the painting itself and moves it: its water ripples and glints, its leaves sway (more in the
 * canopy than near the ground), warm sun rays drift across the whole screen and a few pollen motes
 * float upward. What moves where comes from the painting's motion mask (`mask_<name>.webp`, made by
 * `scripts/sprites/pack.py masks`: red is water, green is leaves, the guides' stages are cleared so
 * no guide ever floats). Past the painting's edge it continues as its mirror image, so the screen has
 * no empty or blurred margin whatever its shape.
 *
 * With a `loop` (Tyler, 2026-11-05: "water flowing, the animals moving"), a seamless video of the painting made by
 * `scripts/sprites/loop.py` (first frame = last frame) is played muted and drawn INSIDE the motion mask only
 * (game/environment/loopVideo.ts). No painting ships a loop yet (`LOOPED_PAINTINGS` in loops.ts is empty).
 *
 * Motion off (reduced motion, calm mode) draws one still frame. Until the first frame is on screen,
 * and wherever WebGL2 is unavailable (and in tests), the `fallback` is shown instead. Purely
 * decorative (`aria-hidden`).
 */

import { type ReactNode, type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { type BiomeId, biomeFor, computeAmbientGust } from "./biomes";
import { LIVING_FRAG, LIVING_VERT } from "./biomeShader";
import type { HabitatAnchor, WorldRipple } from "./habitat";
import { LOOP_UNIT, makeLoopVideo, type PaintingLoop, uploadLoopFrame, videoTexture } from "./loopVideo"; // a painting's seamless video loop, when one ships

/** Where a painting is drawn, in CSS pixels of the box it fills. */
export interface PaintRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface LivingPaintingProps {
  src: string;
  maskSrc: string;
  /** Where the painting sits inside this box, in CSS pixels; without it, it covers the box. */
  rect?: PaintRect | null;
  /**
   * How far the image file reaches past `rect` on each side, as a share of the rect's width (x) and
   * height (y): the world map's file is painted wider than the part its stations are placed on.
   */
  pad?: { x: number; y: number };
  /** Aspect (width / height) of the painting, for covering the box before the image has loaded. */
  aspect: number;
  still: boolean;
  calm?: boolean;
  biome?: BiomeId | string;
  ripplesRef?: RefObject<readonly WorldRipple[]>;
  gustRef?: RefObject<number>;
  habitats?: readonly HabitatAnchor[];
  fallback: ReactNode;
  /** A seamless loop of the painting (game/environment/loops.ts), drawn inside the motion mask; none by default. */
  loop?: PaintingLoop | null;
}

/** Ambient motion runs at 30 frames a second: every movement in it is slow, and a tablet's battery lasts. */
const FRAME_MS = 1000 / 30;
/** The phase a still frame is drawn at (a pleasant arrangement of rays and motes). */
const STILL_T = 14;
const NO_PAD = { x: 0, y: 0 };
const EMPTY_RIPPLES = new Float32Array(16);
const EMPTY_HABITATS = new Float32Array(32);

export function coverRect(aspect: number, w: number, h: number): PaintRect {
  const width = Math.max(w, h * aspect);
  const height = width / aspect;
  return { left: (w - width) / 2, top: (h - height) / 2, width, height };
}

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const sh = gl.createShader(type);
  if (!sh) throw new Error("no shader");
  gl.shaderSource(sh, source);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
  return sh;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  return img.decode().then(() => img);
}

function texture(gl: WebGL2RenderingContext, unit: number, img: HTMLImageElement): WebGLTexture {
  const tex = gl.createTexture();
  if (!tex) throw new Error("no texture");
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  return tex;
}

export function LivingPainting({
  src,
  maskSrc,
  rect = null,
  pad = NO_PAD,
  aspect,
  still,
  calm = false,
  biome = "jungle",
  ripplesRef,
  gustRef,
  habitats,
  fallback,
  loop = null,
}: LivingPaintingProps) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [live, setLive] = useState(false);
  // The latest placement and settings, read by the draw loop without restarting it.
  const state = useRef({ rect, pad, aspect, still, calm, biome, ripplesRef, gustRef, habitats });
  state.current = { rect, pad, aspect, still, calm, biome, ripplesRef, gustRef, habitats };
  const redraw = useRef<() => void>(() => {});

  // biome-ignore lint/correctness/useExhaustiveDependencies: keyed on the loop's file names, not the object, so a re-created `loop` prop does not restart the GL setup
  useEffect(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    if (!canvas || !box) return;
    let gl: WebGL2RenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
    } catch {
      gl = null;
    }
    if (!gl) return;
    const g = gl;
    let disposed = false;
    let raf = 0;
    let last = 0;
    const start = performance.now();
    let draw: (now: number) => void = () => {};
    const textures: WebGLTexture[] = [];

    const prog = g.createProgram();
    if (!prog) return;
    try {
      g.attachShader(prog, compile(g, g.VERTEX_SHADER, LIVING_VERT));
      g.attachShader(prog, compile(g, g.FRAGMENT_SHADER, LIVING_FRAG));
      g.linkProgram(prog);
      if (!g.getProgramParameter(prog, g.LINK_STATUS)) return;
    } catch {
      return;
    }
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL's useProgram, not a React hook
    g.useProgram(prog);
    const buf = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, buf);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const aPos = g.getAttribLocation(prog, "aPos");
    g.enableVertexAttribArray(aPos);
    g.vertexAttribPointer(aPos, 2, g.FLOAT, false, 0, 0);
    const u = (name: string) => g.getUniformLocation(prog, name);
    const uView = u("uView");
    const uRect = u("uRect");
    const uTime = u("uTime");
    const uCalm = u("uCalm");
    const uWeatherKind = u("uWeatherKind");
    const uParticleKind = u("uParticleKind");
    const uLightTint = u("uLightTint");
    const uParticleTint = u("uParticleTint");
    const uStrength = u("uStrength");
    const uWindGust = u("uWindGust");
    const uRipples = u("uRipples");
    const uHabitats = u("uHabitats");
    g.uniform1i(u("uPaint"), 0);
    g.uniform1i(u("uMask"), 1);
    g.uniform1i(u("uLoop"), LOOP_UNIT); // the video loop's texture unit
    const uLoopOn = u("uLoopOn"); // whether a loop frame is drawn
    // The video loop: muted, inline and looping (so it may autoplay on every phone), never while motion is off.
    const video = loop !== null && !still ? makeLoopVideo(loop, box) : null;
    let loopTex: WebGLTexture | null = null; // its texture, made on its first frame
    let lastVideoTime = -1; // the media time last uploaded

    const rippleBuf = new Float32Array(16);
    const habitatBuf = new Float32Array(32);

    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(box.clientWidth * dpr));
      const h = Math.max(1, Math.round(box.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      return dpr;
    };

    Promise.all([loadImage(src), loadImage(maskSrc)])
      .then(([paint, mask]) => {
        if (disposed) return;
        textures.push(texture(g, 0, paint), texture(g, 1, mask));
        draw = (now: number) => {
          const dpr = fit();
          const s = state.current;
          const climate = biomeFor(s.biome);
          const tSec = s.still ? STILL_T : (now - start) / 1000;
          const c = s.rect ?? coverRect(s.aspect, box.clientWidth, box.clientHeight);
          // The whole image file, of which the placed painting is the middle.
          const r = {
            left: c.left - c.width * s.pad.x,
            top: c.top - c.height * s.pad.y,
            width: c.width * (1 + 2 * s.pad.x),
            height: c.height * (1 + 2 * s.pad.y),
          };
          g.viewport(0, 0, canvas.width, canvas.height);
          g.uniform2f(uView, canvas.width, canvas.height);
          g.uniform4f(uRect, r.left * dpr, r.top * dpr, r.width * dpr, r.height * dpr);
          g.uniform1f(uTime, tSec);
          g.uniform1f(uCalm, s.calm ? 1 : 0);
          g.uniform1i(uWeatherKind, climate.weatherCode);
          g.uniform1i(uParticleKind, climate.particleCode);
          g.uniform3f(uLightTint, climate.lightTint[0], climate.lightTint[1], climate.lightTint[2]);
          g.uniform3f(uParticleTint, climate.particleTint[0], climate.particleTint[1], climate.particleTint[2]);
          g.uniform2f(uStrength, climate.waterStrength, climate.foliageStrength);
          g.uniform1f(uWindGust, s.still ? 0.0 : (s.gustRef?.current ?? computeAmbientGust(climate, tSec)));

          if (s.still || !s.ripplesRef?.current?.length) {
            g.uniform4fv(uRipples, EMPTY_RIPPLES);
          } else {
            rippleBuf.fill(0);
            const list = s.ripplesRef.current;
            const startIdx = Math.max(0, list.length - 4);
            for (let i = 0; i < list.length - startIdx; i++) {
              const rp = list[startIdx + i];
              const age = Math.max(0, (now - rp.startedAtMs) / 1000);
              if (age < 2.2) {
                rippleBuf[i * 4] = rp.u;
                rippleBuf[i * 4 + 1] = rp.v;
                rippleBuf[i * 4 + 2] = age;
                rippleBuf[i * 4 + 3] = rp.strength;
              }
            }
            g.uniform4fv(uRipples, rippleBuf);
          }

          if (!s.habitats?.length) {
            g.uniform4fv(uHabitats, EMPTY_HABITATS);
          } else {
            habitatBuf.fill(0);
            const count = Math.min(8, s.habitats.length);
            for (let j = 0; j < count; j++) {
              const hb = s.habitats[j];
              habitatBuf[j * 4] = hb.u;
              habitatBuf[j * 4 + 1] = hb.v;
              habitatBuf[j * 4 + 2] = hb.radiusUv;
              habitatBuf[j * 4 + 3] = hb.aquatic ? 1.0 : 0.2;
            }
            g.uniform4fv(uHabitats, habitatBuf);
          }

          if (video !== null && video.readyState >= 2 && !s.still) {
            if (loopTex === null) {
              loopTex = videoTexture(g);
              textures.push(loopTex);
            }
            lastVideoTime = uploadLoopFrame(g, loopTex, video, lastVideoTime);
            g.uniform1f(uLoopOn, 1); // blend the loop in
          } else g.uniform1f(uLoopOn, 0); // the still painting only

          g.drawArrays(g.TRIANGLES, 0, 3);
        };
        const loop = (now: number) => {
          raf = 0;
          if (disposed || state.current.still || document.hidden) return;
          if (now - last >= FRAME_MS - 2) {
            last = now;
            draw(now);
          }
          raf = requestAnimationFrame(loop);
        };
        redraw.current = () => {
          draw(performance.now());
          if (!raf && !state.current.still) raf = requestAnimationFrame(loop);
        };
        redraw.current();
        setLive(true);
      })
      .catch(() => {});

    const onVisible = () => {
      if (document.hidden) video?.pause(); // a hidden page plays nothing (battery)
      else {
        video?.play().catch(() => {}); // back on screen: the loop plays again
        redraw.current();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => redraw.current());
    ro?.observe(box);
    const onLost = (e: Event) => {
      e.preventDefault();
      setLive(false);
    };
    canvas.addEventListener("webglcontextlost", onLost);
    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      redraw.current = () => {};
      document.removeEventListener("visibilitychange", onVisible);
      canvas.removeEventListener("webglcontextlost", onLost);
      ro?.disconnect();
      // The context is left to the canvas: losing it here would break React's development remount,
      // which runs this effect again on the same canvas.
      g.deleteProgram(prog);
      g.deleteBuffer(buf);
      for (const tex of textures) g.deleteTexture(tex);
      if (video !== null) {
        video.pause(); // stop the loop player
        video.remove(); // and drop it
      }
    };
  }, [src, maskSrc, loop?.webm, loop?.mp4, still]);

  // A new placement, biome, or motion change redraws at once (and restarts the loop).
  // biome-ignore lint/correctness/useExhaustiveDependencies: these are the triggers; redraw reads them through a ref
  useLayoutEffect(() => {
    redraw.current();
  }, [rect?.left, rect?.top, rect?.width, rect?.height, still, calm, biome]);

  return (
    <div ref={boxRef} aria-hidden="true" data-testid="living-painting" data-live={live ? "true" : "false"} style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {!live && fallback}
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", opacity: live ? 1 : 0 }} />
    </div>
  );
}
