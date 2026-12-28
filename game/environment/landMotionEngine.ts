/**
 * Lazy-loaded WebGL2 renderer executing Godot's exact moving-land pipeline inside the browser:
 *   1. Base painting shader (`land.gdshader`): flowing water, falls, sway, rings, heat, cloud shade, caustics, glow, tap rings.
 *   2. Optional 3D-extruded turning gears (`land_gears.gdshader`) + foreground mask (`front.webp`, Tinker Canyon).
 *   3. Dynamic cutout piece atlas (`land_pieces.gdshader`): butterflies, petals, sparkles, pollen, dust, mist.
 */

import type { PaintRect } from "./LivingPainting";
import {
  buildGearQuads,
  buildPieceBatch,
  computeGearTurn,
  GEAR_STRIDE_FLOATS,
  type LandMotionData,
  MAP_H,
  MAP_W,
  MAX_GEARS,
  PIECE_STRIDE_FLOATS,
} from "./landMotionPieces";
import {
  LAND_BASE_FRAG,
  LAND_BASE_VERT,
  LAND_GEARS_FRAG,
  LAND_GEARS_VERT,
  LAND_PIECES_FRAG,
  LAND_PIECES_VERT,
} from "./landMotionShaders";

export interface LandMotionRenderer {
  draw(
    viewW: number,
    viewH: number,
    rectCss: PaintRect,
    dpr: number,
    timeS: number,
    edgePx: number,
    tapsBuf: Float32Array,
  ): void;
  dispose(): void;
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type);
  if (!sh) throw new Error("landMotion: createShader failed");
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh) ?? "compile error";
    gl.deleteShader(sh);
    throw new Error(`landMotion shader: ${log}`);
  }
  return sh;
}

function linkProgram(gl: WebGL2RenderingContext, vertSrc: string, fragSrc: string): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  const prog = gl.createProgram();
  if (!prog) throw new Error("landMotion: createProgram failed");
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog) ?? "link error";
    gl.deleteProgram(prog);
    throw new Error(`landMotion link: ${log}`);
  }
  return prog;
}

function loadImg(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  return img.decode().then(() => img);
}

function uploadTexture(gl: WebGL2RenderingContext, img: HTMLImageElement): WebGLTexture {
  const tex = gl.createTexture();
  if (!tex) throw new Error("landMotion: createTexture failed");
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  // Numerical flow/sway/mask maps must stay crisp with zero mipmaps.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return tex;
}

function flattenVec4(rows: readonly (readonly [number, number, number, number])[], maxCount: number): Float32Array {
  const out = new Float32Array(maxCount * 4);
  for (let i = 0; i < Math.min(maxCount, rows.length); i++) {
    out[i * 4] = rows[i][0];
    out[i * 4 + 1] = rows[i][1];
    out[i * 4 + 2] = rows[i][2];
    out[i * 4 + 3] = rows[i][3];
  }
  return out;
}

/** Loads one moving-land pack and returns a ready WebGL2 renderer, or `null` if unavailable. */
export async function loadLandMotion(
  gl: WebGL2RenderingContext,
  motionLandId: string,
  baseUrl: string,
): Promise<LandMotionRenderer | null> {
  const dir = `${baseUrl}motion/lands/${motionLandId}/`;
  let data: LandMotionData;
  try {
    const res = await fetch(`${dir}land.json`);
    const ct = res.headers.get("content-type") ?? "";
    if (!res.ok || !/json/i.test(ct)) return null;
    data = (await res.json()) as LandMotionData;
  } catch {
    return null;
  }
  if (!data?.u || !data.atlas || !data.pieces) return null;

  const hasGears = Boolean(data.gears?.length && data.front);
  let imgs: HTMLImageElement[];
  try {
    const tasks = [
      loadImg(`${dir}plate.webp`),
      loadImg(`${dir}mask.png`),
      loadImg(`${dir}wave1.png`),
      loadImg(`${dir}wave2.png`),
      loadImg(`${dir}sway.png`),
      loadImg(`${dir}atlas.webp`),
    ];
    if (hasGears) {
      tasks.push(loadImg(`${dir}gears.webp`), loadImg(`${dir}front.webp`));
    }
    imgs = await Promise.all(tasks);
  } catch {
    return null;
  }

  const [plateImg, maskImg, wave1Img, wave2Img, swayImg, atlasImg, gearsImg, frontImg] = imgs;
  const texPlate = uploadTexture(gl, plateImg);
  const texMask = uploadTexture(gl, maskImg);
  const texWave1 = uploadTexture(gl, wave1Img);
  const texWave2 = uploadTexture(gl, wave2Img);
  const texSway = uploadTexture(gl, swayImg);
  const texAtlas = uploadTexture(gl, atlasImg);
  const texGears = gearsImg ? uploadTexture(gl, gearsImg) : null;
  const texFront = frontImg ? uploadTexture(gl, frontImg) : null;

  const baseProg = linkProgram(gl, LAND_BASE_VERT, LAND_BASE_FRAG);
  const pieceProg = linkProgram(gl, LAND_PIECES_VERT, LAND_PIECES_FRAG);
  const gearProg = hasGears ? linkProgram(gl, LAND_GEARS_VERT, LAND_GEARS_FRAG) : null;

  // Layer 1: full-screen triangle VAO.
  const baseVao = gl.createVertexArray();
  const baseBuf = gl.createBuffer();
  gl.bindVertexArray(baseVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, baseBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const basePos = gl.getAttribLocation(baseProg, "aPos");
  gl.enableVertexAttribArray(basePos);
  gl.vertexAttribPointer(basePos, 2, gl.FLOAT, false, 0, 0);

  gl.useProgram(baseProg);
  const bu = (n: string) => gl.getUniformLocation(baseProg, n);
  const baseLocs = {
    view: bu("uView"),
    rect: bu("uRect"),
    t: bu("uT"),
    taps: bu("uTaps"),
    edge: bu("uEdge"),
  };
  const u = data.u;
  const flow = u.flow ?? [1e9, 1e9, 0, 0];
  gl.uniform1i(bu("uPlate"), 0);
  gl.uniform1i(bu("uMask"), 1);
  gl.uniform1i(bu("uWave1"), 2);
  gl.uniform1i(bu("uWave2"), 3);
  gl.uniform1i(bu("uSway"), 4);
  gl.uniform4f(bu("uPer"), u.per[0], u.per[1], u.per[2], u.per[3]);
  gl.uniform4f(bu("uFlow"), flow[0], flow[1], flow[2], flow[3]);
  gl.uniform4f(bu("uHeat"), u.heat[0], u.heat[1], u.heat[2], u.heat[3]);
  gl.uniform4f(bu("uShade"), u.shade[0], u.shade[1], u.shade[2], u.shade[3]);
  gl.uniform4f(bu("uCaus"), u.caus[0], u.caus[1], u.caus[2], u.caus[3]);
  gl.uniform4fv(bu("uRings"), flattenVec4(u.rings, 12));
  gl.uniform4f(bu("uSwayP"), u.sway[0], u.sway[1], u.sway[2], u.sway[3]);
  gl.uniform3f(bu("uGlowC"), u.glowc[0], u.glowc[1], u.glowc[2]);
  gl.uniform2f(bu("uGlow"), u.glow[0], u.glow[1]);

  // Layer 2: optional 3D gears VAO + foreground overlay quad.
  let gearVao: WebGLVertexArrayObject | null = null;
  let gearBuf: WebGLBuffer | null = null;
  let gearVertCount = 0;
  let gearLocs: { view: WebGLUniformLocation | null; rect: WebGLUniformLocation | null; turn: WebGLUniformLocation | null } | null = null;
  const gearTurnBuf = new Float32Array(MAX_GEARS * 4);
  let frontVao: WebGLVertexArrayObject | null = null;
  let frontBuf: WebGLBuffer | null = null;

  if (gearProg && data.gears && gearsImg && data.front && frontImg) {
    const gVerts = buildGearQuads(data.gears, gearsImg.naturalHeight, gearsImg.naturalWidth, gearsImg.naturalHeight);
    gearVertCount = gVerts.length / GEAR_STRIDE_FLOATS;
    gearVao = gl.createVertexArray();
    gearBuf = gl.createBuffer();
    gl.bindVertexArray(gearVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gearBuf);
    gl.bufferData(gl.ARRAY_BUFFER, gVerts, gl.STATIC_DRAW);
    const bpe = 4;
    const stride = GEAR_STRIDE_FLOATS * bpe;
    const gp = gl.getAttribLocation(gearProg, "aPos");
    const gu = gl.getAttribLocation(gearProg, "aUv");
    const gi = gl.getAttribLocation(gearProg, "aGear");
    gl.enableVertexAttribArray(gp);
    gl.vertexAttribPointer(gp, 2, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(gu);
    gl.vertexAttribPointer(gu, 2, gl.FLOAT, false, stride, 2 * bpe);
    gl.enableVertexAttribArray(gi);
    gl.vertexAttribPointer(gi, 1, gl.FLOAT, false, stride, 4 * bpe);

    gl.useProgram(gearProg);
    const guLoc = (n: string) => gl.getUniformLocation(gearProg, n);
    gl.uniform1i(guLoc("uGears"), 0);
    const whereArr = data.gears.map((g) => [g.x, g.y, g.wide, g.eye] as const);
    const wheelArr = data.gears.map((g) => [g.tip, g.root, g.hole, g.teeth] as const);
    const toothArr = data.gears.map((g) => [g.half, g.top, g.spokes, g.spoke] as const);
    gl.uniform4fv(guLoc("uWhere"), flattenVec4(whereArr, MAX_GEARS));
    gl.uniform4fv(guLoc("uWheel"), flattenVec4(wheelArr, MAX_GEARS));
    gl.uniform4fv(guLoc("uTooth"), flattenVec4(toothArr, MAX_GEARS));
    gearLocs = { view: guLoc("uView"), rect: guLoc("uRect"), turn: guLoc("uTurn") };

    const [fx, fy, fw, fh] = data.front;
    const fVerts = new Float32Array([
      fx, fy, 0, 0, 1, 0, 0,
      fx + fw, fy, 1, 0, 1, 0, 0,
      fx + fw, fy + fh, 1, 1, 1, 0, 0,
      fx, fy, 0, 0, 1, 0, 0,
      fx + fw, fy + fh, 1, 1, 1, 0, 0,
      fx, fy + fh, 0, 1, 1, 0, 0,
    ]);
    frontVao = gl.createVertexArray();
    frontBuf = gl.createBuffer();
    gl.bindVertexArray(frontVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, frontBuf);
    gl.bufferData(gl.ARRAY_BUFFER, fVerts, gl.STATIC_DRAW);
    const fp = gl.getAttribLocation(pieceProg, "aPos");
    const fu = gl.getAttribLocation(pieceProg, "aUv");
    const fhAttr = gl.getAttribLocation(pieceProg, "aHow");
    const pStride = PIECE_STRIDE_FLOATS * bpe;
    gl.enableVertexAttribArray(fp);
    gl.vertexAttribPointer(fp, 2, gl.FLOAT, false, pStride, 0);
    gl.enableVertexAttribArray(fu);
    gl.vertexAttribPointer(fu, 2, gl.FLOAT, false, pStride, 2 * bpe);
    gl.enableVertexAttribArray(fhAttr);
    gl.vertexAttribPointer(fhAttr, 3, gl.FLOAT, false, pStride, 4 * bpe);
  }

  // Layer 3: dynamic cutout pieces VAO.
  const pieceScratch = new Float32Array(Math.max(1, data.pieces.length) * 6 * PIECE_STRIDE_FLOATS);
  const pieceVao = gl.createVertexArray();
  const pieceBuf = gl.createBuffer();
  gl.bindVertexArray(pieceVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, pieceBuf);
  gl.bufferData(gl.ARRAY_BUFFER, pieceScratch.byteLength, gl.DYNAMIC_DRAW);
  const pStride = PIECE_STRIDE_FLOATS * 4;
  const pp = gl.getAttribLocation(pieceProg, "aPos");
  const pu = gl.getAttribLocation(pieceProg, "aUv");
  const ph = gl.getAttribLocation(pieceProg, "aHow");
  gl.enableVertexAttribArray(pp);
  gl.vertexAttribPointer(pp, 2, gl.FLOAT, false, pStride, 0);
  gl.enableVertexAttribArray(pu);
  gl.vertexAttribPointer(pu, 2, gl.FLOAT, false, pStride, 8);
  gl.enableVertexAttribArray(ph);
  gl.vertexAttribPointer(ph, 3, gl.FLOAT, false, pStride, 16);

  gl.useProgram(pieceProg);
  const puLoc = (n: string) => gl.getUniformLocation(pieceProg, n);
  gl.uniform1i(puLoc("uAtlas"), 0);
  gl.uniform1i(puLoc("uMask"), 1);
  gl.uniform1i(puLoc("uWave2"), 2);
  const pieceLocs = { view: puLoc("uView"), rect: puLoc("uRect"), edge: puLoc("uEdge") };

  gl.bindVertexArray(null);
  const atlasW = atlasImg.naturalWidth || 1;
  const atlasH = atlasImg.naturalHeight || 1;
  const aspectCheck = MAP_W / MAP_H;

  return {
    draw(viewW, viewH, rectCss, dpr, timeS, edgePx, tapsBuf) {
      const rx = rectCss.left * dpr;
      const ry = rectCss.top * dpr;
      const rw = rectCss.width * dpr;
      const rh = rectCss.height * dpr;
      if (rw < 1 || rh < 1 || aspectCheck <= 0) return;

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(baseProg);
      gl.bindVertexArray(baseVao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texPlate);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, texMask);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, texWave1);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, texWave2);
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, texSway);
      gl.uniform2f(baseLocs.view, viewW, viewH);
      gl.uniform4f(baseLocs.rect, rx, ry, rw, rh);
      gl.uniform1f(baseLocs.t, timeS);
      gl.uniform4fv(baseLocs.taps, tapsBuf);
      gl.uniform1f(baseLocs.edge, edgePx);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (gearProg && gearVao && gearLocs && texGears && data.gears && gearVertCount > 0) {
        computeGearTurn(data.gears, timeS, gearTurnBuf);
        gl.useProgram(gearProg);
        gl.bindVertexArray(gearVao);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texGears);
        gl.uniform2f(gearLocs.view, viewW, viewH);
        gl.uniform4f(gearLocs.rect, rx, ry, rw, rh);
        gl.uniform4fv(gearLocs.turn, gearTurnBuf);
        gl.drawArrays(gl.TRIANGLES, 0, gearVertCount);

        if (frontVao && texFront) {
          gl.useProgram(pieceProg);
          gl.bindVertexArray(frontVao);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, texFront);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, texMask);
          gl.activeTexture(gl.TEXTURE2);
          gl.bindTexture(gl.TEXTURE_2D, texWave2);
          gl.uniform2f(pieceLocs.view, viewW, viewH);
          gl.uniform4f(pieceLocs.rect, rx, ry, rw, rh);
          gl.uniform1f(pieceLocs.edge, edgePx);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      }

      const batch = buildPieceBatch(data, timeS, atlasW, atlasH, pieceScratch);
      if (batch.vertexCount > 0) {
        gl.useProgram(pieceProg);
        gl.bindVertexArray(pieceVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, pieceBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.data.subarray(0, batch.vertexCount * PIECE_STRIDE_FLOATS));
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texAtlas);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, texMask);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, texWave2);
        gl.uniform2f(pieceLocs.view, viewW, viewH);
        gl.uniform4f(pieceLocs.rect, rx, ry, rw, rh);
        gl.uniform1f(pieceLocs.edge, edgePx);
        gl.drawArrays(gl.TRIANGLES, 0, batch.vertexCount);
      }

      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);
    },
    dispose() {
      for (const tex of [texPlate, texMask, texWave1, texWave2, texSway, texAtlas, texGears, texFront]) {
        if (tex) gl.deleteTexture(tex);
      }
      for (const v of [baseVao, gearVao, frontVao, pieceVao]) {
        if (v) gl.deleteVertexArray(v);
      }
      for (const b of [baseBuf, gearBuf, frontBuf, pieceBuf]) {
        if (b) gl.deleteBuffer(b);
      }
      gl.deleteProgram(baseProg);
      gl.deleteProgram(pieceProg);
      if (gearProg) gl.deleteProgram(gearProg);
    },
  };
}
