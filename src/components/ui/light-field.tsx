"use client";
import { useEffect, useRef } from "react";

/**
 * A slow, folded field of light over deep water blue, printed through a fine 4×4 ordered dither so it reads like
 * sunlight through a pool. The look follows the light field behind Featurebase's hero and closing banner as captured
 * on 21st.dev; this is our own WebGL1 implementation and colours.
 *
 * Draws at half resolution and about 30 frames a second, pauses when off screen or in a background tab, and shows
 * one still frame under reduced motion. Without WebGL the CSS background (a blue gradient) shows instead.
 */
const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const FRAG = `precision highp float;
uniform vec2 uSize;
uniform float uTime;
uniform vec3 uBase;
uniform vec3 uGlow;
uniform vec2 uOrigin;

float bayer(vec2 c){
  vec2 m=mod(floor(c),4.);
  float a=mod(m.x+m.y*4.,16.);
  // 4x4 Bayer matrix, row-major.
  if(a<1.)return 0.;if(a<2.)return 8.;if(a<3.)return 2.;if(a<4.)return 10.;
  if(a<5.)return 12.;if(a<6.)return 4.;if(a<7.)return 14.;if(a<8.)return 6.;
  if(a<9.)return 3.;if(a<10.)return 11.;if(a<11.)return 1.;if(a<12.)return 9.;
  if(a<13.)return 15.;if(a<14.)return 7.;if(a<15.)return 13.;return 5.;
}

void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uSize)/uSize.y;
  float t=uTime*.185+9.5168;
  float breathe=.5+.25*(sin(uTime*.165+1.)-sin(uTime*.2475));
  vec2 v=(uv-uOrigin)*(.82-breathe*.08);
  float a=1.25;
  v=mat2(cos(a),sin(a),-sin(a),cos(a))*v;
  mat2 fold=mat2(-.5155,.8569,-.9693,-.5155);
  vec3 acc=vec3(0.);
  for(int j=1;j<=80;j++){
    float i=float(j);
    v.x-=sin(v.y*.4+t+i*.009)*.16;
    v.y-=sin(v.x*2.9-t+i*.022)*.022;
    v=fold*v*.952;
    vec2 q=(v-vec2(.33+breathe*.1,.005))*vec2(2.05,.146);
    float g=.0019/(dot(q,q)+.0058)*(.28+breathe*.4)*exp2(-length(v)*.27);
    float s=.5+.5*sin(i*.142+t*1.2+length(v)*2.16);
    acc+=g*mix(uGlow,vec3(1.),.35+.4*s);
  }
  acc=(acc*(2.51*acc+.03))/(acc*(2.43*acc+.59)+.14);
  acc=clamp(acc,0.,1.);
  float lum=dot(acc,vec3(.2126,.7152,.0722));
  float step8=floor(pow(lum,.8)*8.+bayer(gl_FragCoord.xy)/16.)/8.;
  vec3 printed=acc*pow(step8,1.2)/max(lum,.0001);
  acc=mix(acc,printed,smoothstep(.03,.14,lum)*.45);
  gl_FragColor=vec4(uBase+acc*(1.-uBase),1.);
}`;

function hex(c: string): [number, number, number] {
  const m = c.trim().replace("#", "");
  const n = parseInt(m.length === 3 ? m.replace(/./g, (x) => x + x) : m, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function LightField({
  className = "",
  base = "#0f58cc",
  glow = "#9fdcff",
  origin = [-0.44, -0.9],
}: {
  className?: string;
  base?: string;
  glow?: string;
  origin?: [number, number];
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) return;
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uSize = gl.getUniformLocation(prog, "uSize");
    const uTime = gl.getUniformLocation(prog, "uTime");
    gl.uniform3fv(gl.getUniformLocation(prog, "uBase"), hex(base));
    gl.uniform3fv(gl.getUniformLocation(prog, "uGlow"), hex(glow));
    gl.uniform2f(gl.getUniformLocation(prog, "uOrigin"), origin[0], origin[1]);
    canvas.dataset.ready = "";

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    let elapsed = 0;
    let visible = true;
    const draw = () => {
      const w = Math.max(1, Math.round(canvas.clientWidth * 0.5));
      const h = Math.max(1, Math.round(canvas.clientHeight * 0.5));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(uSize, w, h);
      gl.uniform1f(uTime, elapsed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 33) return;
      elapsed += Math.min((now - last) / 1000, 0.1);
      last = now;
      draw();
    };
    const run = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (reduced || !visible || document.hidden) return draw();
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = Boolean(e?.isIntersecting);
      run();
    });
    io.observe(canvas);
    const ro = new ResizeObserver(() => draw());
    ro.observe(canvas);
    document.addEventListener("visibilitychange", run);
    run();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", run);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [base, glow, origin[0], origin[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  return <canvas ref={ref} aria-hidden="true" className={`light-field ${className}`} />;
}
