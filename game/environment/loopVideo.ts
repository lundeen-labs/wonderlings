/**
 * The video side of a painting's seamless loop (game/environment/loops.ts): a hidden player that keeps decoding the
 * loop, and the GPU texture its frames are uploaded to. LivingPainting draws the loop's frame inside the motion mask
 * only, so the water flows and the leaves sway while the rest stays the sharp still painting.
 */

/** A painting loop's two encodings (`<stem>.loop.webm` AV1 and `<stem>.loop.mp4` H.264). */
export interface PaintingLoop {
  webm: string;
  mp4: string;
}

/**
 * A hidden, muted, inline, looping video of the painting, appended to `box` so every browser decodes it (iOS Safari
 * pauses detached or display:none videos). Inputs: the loop's sources, the painting's box. Returns the video element.
 * Changes the DOM (one invisible 1 px element); playback starts at once, and a refusal (iOS Low Power Mode) simply
 * leaves the still painting on screen.
 */
export function makeLoopVideo(loop: PaintingLoop, box: HTMLElement): HTMLVideoElement {
  const v = document.createElement("video"); // the player
  v.muted = true; // muted: allowed to autoplay
  v.loop = true; // the clip's last frame leads into its first
  v.playsInline = true; // never full screen on a phone
  v.autoplay = true; // start as soon as it can
  v.preload = "auto"; // fetch it all (it is a few MB)
  v.setAttribute("aria-hidden", "true"); // decoration only
  v.style.cssText = "position:absolute;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none"; // invisible, still decoded
  const sources: Array<[string, string]> = [
    [loop.webm, 'video/webm; codecs="av01.0.08M.08"'], // AV1 first
    [loop.mp4, "video/mp4"], // H.264 for the rest
  ];
  for (const [url, type] of sources) {
    const source = document.createElement("source"); // one encoding
    source.src = url; // its file
    source.type = type; // so the browser skips what it cannot play
    v.appendChild(source); // offer it
  }
  box.appendChild(v); // in the page, so it decodes everywhere
  v.play().catch(() => {}); // start it (a refusal keeps the still painting)
  return v;
}

/** The texture unit the loop's frames use (0 is the painting, 1 its mask). */
export const LOOP_UNIT = 2;

/** A texture for video frames: no mipmaps (a frame is uploaded every draw), clamped, smooth. Input: the context. */
export function videoTexture(g: WebGL2RenderingContext): WebGLTexture {
  const tex = g.createTexture(); // the texture
  if (!tex) throw new Error("no texture"); // the context is gone
  g.activeTexture(g.TEXTURE0 + LOOP_UNIT);
  g.bindTexture(g.TEXTURE_2D, tex);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); // the shader mirrors the coordinates itself
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); // smooth when drawn smaller
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); // smooth when drawn bigger
  return tex;
}

/**
 * Upload the video's current frame when it has advanced. Inputs: the context, the texture, the video and the media
 * time last uploaded. Returns the media time now uploaded (unchanged when the frame had not moved on).
 */
export function uploadLoopFrame(g: WebGL2RenderingContext, tex: WebGLTexture, video: HTMLVideoElement, lastTime: number): number {
  if (video.currentTime === lastTime) return lastTime; // the same decoded frame: no full-frame upload
  g.activeTexture(g.TEXTURE0 + LOOP_UNIT);
  g.bindTexture(g.TEXTURE_2D, tex);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, video);
  return video.currentTime;
}
