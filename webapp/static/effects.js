/* One animation clock drives every glow and the procedural refractive glass.
   The glass lens is rendered in WebGL, sampling a warped scene separately for
   red/green/blue. Text stays in the DOM and remains crisp and accessible. */
(() => {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const pref = () =>
    localStorage.getItem("campus-motion") !== "off" && !media.matches;
  let pointer = [0.55, 0.4],
    target = [0.55, 0.4],
    last = 0,
    frame;
  let bindings = [];
  const fragment = `
precision mediump float;
uniform vec2 resolution;
uniform vec2 mouse;
uniform float time;
uniform float pulse;
uniform float orb;
varying vec2 uv;
float line(vec2 p, float k) { return smoothstep(.012,0.,abs(sin(p.x*k + sin(p.y*2.+time*.1)*.3)))*.025; }
vec3 scene(vec2 p) {
  vec3 col=vec3(.026,.029,.035);
  vec2 a=vec2(.52+.24*sin(time*.07),.22+.12*cos(time*.09));
  col+=vec3(.085,.095,.115)*exp(-length((p-a)*vec2(1.1,1.7))*3.);
  col+=vec3(.04,.048,.065)*exp(-length(p-vec2(.9,.8))*4.);
  col+=vec3(.13,.15,.19)*line(p+time*.003,35.);
  return col;
}
void main(){
 vec2 p=uv; float aspect=resolution.x/resolution.y;
 vec2 center=mix(vec2(.72,.38), vec2(.5),orb);
 center+= (mouse-.5)*mix(.045,.13,orb);
 vec2 q=(p-center)*vec2(aspect,1.);
 float radius=mix(.23,.29,orb), d=length(q);
 float mask=1.-smoothstep(radius-.009,radius+.009,d);
 float depth=sqrt(max(0.,1.-pow(d/radius,2.)));
 vec2 n=q/(radius+.001);
 vec2 warp=n*(.042+.05*(1.-depth)); warp.x/=aspect;
 vec3 base=scene(p);
 vec3 lens=vec3(scene(p+warp*1.10).r,scene(p+warp).g,scene(p+warp*.88).b);
 float rim=pow(1.-depth,3.)*mask;
 float highlight=pow(max(0.,dot(normalize(q+vec2(.0001)),normalize(vec2(-.65,.75)))),9.);
 lens+=vec3(.32,.37,.44)*(rim*(.14+highlight*.9)+.018*depth)*(.8+pulse*.3);
 lens+=vec3(.29,.34,.42)*exp(-length(q-vec2(-radius*.35,radius*.6))*45.)*.28;
 vec3 color=mix(base,lens,mask);
 float halo=exp(-abs(d-radius)*70.)*.025*(.5+pulse);
 color+=vec3(.62,.74,.91)*halo;
 if(orb>.5){color=mix(vec3(.025,.032,.045),color*1.8,.9);}
 gl_FragColor=vec4(color,1.);
}`;
  function setup(canvas, orb = false) {
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: true,
      powerPreference: "low-power",
    });
    if (!gl) {
      canvas.style.background =
        "radial-gradient(ellipse,#477e5733,transparent 65%)";
      return;
    }
    function shader(type, src) {
      const result = gl.createShader(type);
      gl.shaderSource(result, src);
      gl.compileShader(result);
      if (!gl.getShaderParameter(result, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(result));
      return result;
    }
    const program = gl.createProgram();
    gl.attachShader(
      program,
      shader(
        gl.VERTEX_SHADER,
        "attribute vec2 position; varying vec2 uv; void main(){ uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}",
      ),
    );
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uniforms = Object.fromEntries(
      ["resolution", "mouse", "time", "pulse", "orb"].map((k) => [
        k,
        gl.getUniformLocation(program, k),
      ]),
    );
    return {
      canvas,
      draw(t, pulse) {
        if (!canvas.isConnected) return;
        const ratio = Math.min(devicePixelRatio, 1.5),
          w = Math.round(canvas.clientWidth * ratio),
          h = Math.round(canvas.clientHeight * ratio);
        if (!w || !h) return;
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          gl.viewport(0, 0, w, h);
        }
        gl.useProgram(program);
        gl.uniform2f(uniforms.resolution, w, h);
        gl.uniform2f(uniforms.mouse, pointer[0], 1 - pointer[1]);
        gl.uniform1f(uniforms.time, t);
        gl.uniform1f(uniforms.pulse, pulse);
        gl.uniform1f(uniforms.orb, orb ? 1 : 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
      dispose() {
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      },
    };
  }
  try {
    const bg = setup(document.querySelector("#atmosphere"));
    if (bg) bindings.push(bg);
  } catch (e) {
    console.warn("Glass fallback enabled", e.message);
  }
  function animate(ms) {
    frame = requestAnimationFrame(animate);
    if (document.hidden || ms - last < 32) return;
    last = ms;
    const moving = pref(),
      t = moving ? ms / 1000 : 0;
    const pulse = moving ? 0.5 + 0.5 * Math.sin((t * Math.PI) / 4) : 0.35;
    document.documentElement.style.setProperty("--pulse", pulse.toFixed(3));
    if (moving) {
      pointer[0] += (target[0] - pointer[0]) * 0.06;
      pointer[1] += (target[1] - pointer[1]) * 0.06;
    } else pointer = [0.55, 0.4];
    for (const b of bindings) b.draw(t, pulse);
  }
  animate(0);
  window.campusEffects = {
    refresh() {
      bindings = bindings.filter((b) => {
        if (!b.canvas.isConnected) {
          b.dispose();
          return false;
        }
        return true;
      });
      document.querySelectorAll(".orbit-canvas:not([data-gl])").forEach((c) => {
        c.dataset.gl = "true";
        try {
          const b = setup(c, true);
          if (b) bindings.push(b);
        } catch (e) {}
      });
    },
    setMotion(on) {
      localStorage.setItem("campus-motion", on ? "on" : "off");
      document.body.classList.toggle("motion-off", !on);
    },
    enabled: pref,
  };
  document.body.classList.toggle("motion-off", !pref());
  document.addEventListener(
    "pointermove",
    (e) => {
      target = [e.clientX / innerWidth, e.clientY / innerHeight];
      if (!pref() || e.pointerType === "touch") return;
      const card = e.target.closest(".glass,.quick-action,.demo-account");
      if (card) {
        const r = card.getBoundingClientRect(),
          x = (e.clientX - r.left) / r.width,
          y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", `${x * 100}%`);
        card.style.setProperty("--my", `${y * 100}%`);
        card.style.setProperty("--hover", "1");
        if (card.classList.contains("tilt")) {
          card.style.setProperty("--rx", `${(y - 0.5) * -3}deg`);
          card.style.setProperty("--ry", `${(x - 0.5) * 3}deg`);
          card.style.setProperty("--ty", "-2px");
        }
      }
      const map = e.target.closest(".campus-map");
      if (map) {
        const r = map.getBoundingClientRect();
        map.style.setProperty(
          "--mapx",
          `${((e.clientY - r.top) / r.height - 0.5) * -5}deg`,
        );
        map.style.setProperty(
          "--mapy",
          `${((e.clientX - r.left) / r.width - 0.5) * 5}deg`,
        );
      }
      const btn = e.target.closest(".btn");
      if (btn) {
        const r = btn.getBoundingClientRect();
        btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.045}px,${(e.clientY - r.top - r.height / 2) * 0.08}px)`;
      }
    },
    { passive: true },
  );
  document.addEventListener(
    "pointerout",
    (e) => {
      const target = e.target.closest(".glass,.btn,.campus-map");
      if (target && !target.contains(e.relatedTarget)) {
        ["--rx", "--ry", "--ty", "--hover", "--mapx", "--mapy"].forEach((p) =>
          target.style.removeProperty(p),
        );
        if (target.classList.contains("btn")) target.style.transform = "";
      }
    },
    { passive: true },
  );
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".btn");
    if (!b || !pref()) return;
    const r = b.getBoundingClientRect(),
      dot = document.createElement("span");
    dot.className = "ripple";
    dot.style.left = `${e.clientX - r.left}px`;
    dot.style.top = `${e.clientY - r.top}px`;
    b.append(dot);
    setTimeout(() => dot.remove(), 750);
  });
})();
