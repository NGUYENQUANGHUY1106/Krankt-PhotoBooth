import { applyColor, intensity, size, table } from '../features/filters/engine';
import type { ColorEdit } from '../types/studio-edit';

const vertex = `#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=vec2(p.x,1.-p.y);
  gl_Position=vec4(2.*p-1.,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
uniform sampler2D camera;
uniform highp sampler3D lut;
uniform float amount;
in vec2 uv;
out vec4 color;
void main(){
  vec4 src=texture(camera,uv);
  vec3 mapped=texture(lut,(src.rgb*16.+.5)/17.).rgb;
  color=vec4(mix(src.rgb,mapped,amount),src.a);
}`;

type Draw = (video: HTMLVideoElement, edit: ColorEdit) => void;

function gpu(canvas: HTMLCanvasElement, cleanup: (() => void)[]): Draw {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false });
  if (!gl || !gl.getExtension('OES_texture_float_linear')) throw Error('WebGL2');
  const program = gl.createProgram();
  if (!program) throw Error('program');
  cleanup.push(() => gl.deleteProgram(program));
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw Error('shader');
    cleanup.push(() => gl.deleteShader(shader));
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('link');
  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program, 'lut'), 1);
  const amount = gl.getUniformLocation(program, 'amount');
  for (const target of [gl.TEXTURE_2D, gl.TEXTURE_3D]) {
    const texture = gl.createTexture();
    if (!texture) throw Error('texture');
    cleanup.push(() => gl.deleteTexture(texture));
    gl.activeTexture(target === gl.TEXTURE_2D ? gl.TEXTURE0 : gl.TEXTURE1);
    gl.bindTexture(target, texture);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) {
      gl.texParameteri(target, wrap, gl.CLAMP_TO_EDGE);
    }
  }
  let current: string | undefined;
  return (video, edit) => {
    if (gl.isContextLost()) throw Error('context');
    if (current !== edit.filter) {
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGB32F, size, size, size, 0, gl.RGB, gl.FLOAT, table(edit.filter));
      current = edit.filter;
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    gl.uniform1f(amount, intensity(edit));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (gl.getError() !== gl.NO_ERROR) throw Error('draw');
  };
}

function cpu(canvas: HTMLCanvasElement): Draw {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw Error('Canvas');
  return (video, edit) => {
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    applyColor(image.data, edit);
    ctx.putImageData(image, 0, 0);
  };
}

export function startLiveFilter(host: HTMLDivElement, video: HTMLVideoElement,
  read: () => ColorEdit, fail: () => void) {
  const cleanup: (() => void)[] = [];
  let canvas: HTMLCanvasElement | undefined;
  let draw: Draw | undefined;
  let software = false;
  let handle = 0;
  let closed = false;
  let last = -Infinity;
  let longest = 640;
  const videoFrames = typeof video.requestVideoFrameCallback === 'function';
  function release() {
    for (const dispose of cleanup.splice(0).reverse()) dispose();
    canvas?.remove();
    canvas = undefined;
    draw = undefined;
  }
  function setup() {
    const next = document.createElement('canvas');
    next.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
    next.dataset.renderer = software ? 'canvas2d' : 'webgl2';
    draw = software ? cpu(next) : gpu(next, cleanup);
    host.replaceChildren(next);
    canvas = next;
  }
  function render(edit: ColorEdit) {
    if (!canvas || !draw) return;
    const scale = Math.min(1, (software ? longest : 1280) / Math.max(video.videoWidth, video.videoHeight));
    const w = Math.max(1, Math.round(video.videoWidth * scale));
    const h = Math.max(1, Math.round(video.videoHeight * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const start = performance.now();
    draw(video, edit);
    if (software && performance.now() - start > 36 && longest > 360) longest -= 96;
    canvas.style.visibility = 'visible';
  }
  function tick(now: number) {
    if (closed) return;
    const edit = read();
    if (edit.amount === 0 || edit.filter === 'original') {
      if (canvas) canvas.style.visibility = 'hidden';
    } else if (video.readyState >= 2 && video.videoWidth && (videoFrames || now - last >= 32)) {
      last = now;
      try {
        if (!draw) setup();
        render(edit);
      } catch {
        release();
        if (!software) software = true;
        else fail();
      }
    }
    handle = videoFrames ? video.requestVideoFrameCallback(tick) : requestAnimationFrame(tick);
  }
  tick(performance.now());
  return () => {
    closed = true;
    if (videoFrames) video.cancelVideoFrameCallback(handle);
    else cancelAnimationFrame(handle);
    release();
  };
}
