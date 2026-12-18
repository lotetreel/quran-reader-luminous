"use strict";

// Majlis nasheeds use three movable text blocks and a shared call to the congregation.
const Nasheed = (() => {
  const key = "majlis.nasheed.layout.v1";
  const fonts = { ar: ["Scheherazade New", "Amiri"], tr: ["Manrope", "Literata"], en: ["Literata", "Manrope"] };
  const languages = Object.keys(fonts);
  function defaults() {
    const layout = { motion: !matchMedia("(prefers-reduced-motion: reduce)").matches };
    languages.forEach((lang, i) => {
      layout[lang] = { font: fonts[lang][0], order: i, size: 100, offset: 0, lift: 0 };
    });
    return layout;
  }
  let layout = defaults();
  let scene = null;
  const selected = () => layout[$("#mjLanguage").value];

  function bind() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved && languages.every(l => fonts[l].includes(saved[l]?.font) &&
          ["order", "size", "offset", "lift"].every(k => Number.isFinite(saved[l][k])))) layout = saved;
    } catch { /* Storage can be disabled in a private window. */ }
    $("#mjLayout").onclick = () => toggle($("#mjSettings").hidden);
    $("#mjDone").onclick = () => toggle(false);
    $("#mjLanguage").onchange = sync;
    $("#mjReset").onclick = () => { layout = defaults(); update(); };
    $("#mjMotion").onchange = e => { layout.motion = e.target.checked; update(); };
    $("#mjFont").onchange = e => { selected().font = e.target.value; update(); };
    $("#mjOrder").onchange = e => {
      const other = languages.find(l => layout[l].order === +e.target.value);
      layout[other].order = selected().order;
      selected().order = +e.target.value;
      update();
    };
    for (const field of ["Size", "Offset", "Lift"]) {
      $("#mj" + field).oninput = e => {
        selected()[field.toLowerCase()] = +e.target.value;
        update();
      };
    }
    window.addEventListener("resize", () => {
      if (scene) NasheedLandscape.start(scene, layout.motion);
    });
  }

  function sync() {
    const prefs = selected();
    const list = $("#mjFont");
    list.replaceChildren(...fonts[$("#mjLanguage").value].map(f => new Option(f, f)));
    list.value = prefs.font;
    $("#mjOrder").value = prefs.order;
    $("#mjMotion").checked = layout.motion;
    for (const field of ["Size", "Offset", "Lift"]) {
      const input = $("#mj" + field);
      input.value = prefs[field.toLowerCase()];
      input.nextElementSibling.value = input.value + "%";
    }
  }

  function update() {
    try { localStorage.setItem(key, JSON.stringify(layout)); } catch { /* session only */ }
    sync();
    fitMajlis();
    if (NasheedLandscape.running !== layout.motion) NasheedLandscape.start(scene, layout.motion);
  }

  function toggle(open) {
    $("#mjSettings").hidden = !open;
    $("#mjLayout").setAttribute("aria-expanded", String(open));
    if (open) { sync(); $("#mjLanguage").focus(); }
    else if ($("#mjSettings").contains(document.activeElement)) document.activeElement.blur();
    mjWake();
  }

  function stop() {
    scene = null;
    NasheedLandscape.stop();
    toggle(false);
    $("#mjLayout").hidden = true;
  }

  function response(cue) {
    return `<span class="mj-call"><span lang="ar" dir="rtl">${escapeHtml(cue.ar)}</span>
      <span lang="ar-Latn">${escapeHtml(cue.tr)}</span><span>${escapeHtml(cue.en)}</span></span>`;
  }

  // Preserve links to the original verses as new opening lines are added.
  function slides(song) {
    const result = [];
    song.verses.forEach((v, i) => {
      for (let line = 0; line <= v.ar.length; line++) {
        result.push({ kind: "verse", verse: result.length + 1, stanza: i + 1, line });
      }
    });
    if (song.opening) {
      result.unshift(...song.opening.ar.map((_, line) => ({
        kind: "verse", verse: `opening-${line + 1}`, stanza: "opening", line
      })));
    }
    if (song.intro) result.unshift({ kind: "title", verse: 0, stanza: 0 });
    return result;
  }

  function slide(song, { stanza, line }) {
    const intro = stanza === 0;
    const v = intro ? song.intro : stanza === "opening" ? song.opening : song.verses[stanza - 1];
    const background = v.scenes?.[line] || v.scene;
    $("#mjLayout").hidden = false;
    if (scene !== background) {
      scene = background;
      NasheedLandscape.start(scene, layout.motion);
    }
    const cue = line === v.ar.length;
    const node = el("div", "mj-slide mj-song");
    node.classList.toggle("mj-response", cue);
    node.classList.toggle("mj-intro", intro);
    for (const lang of languages) {
      const block = el("div", "mj-lyrics mj-lyrics-" + lang);
      block.lang = lang === "tr" ? "ar-Latn" : lang;
      if (lang === "ar") block.dir = "rtl";
      const text = intro ? v[lang].join("\n") : cue ? song.response[lang] : v[lang][line];
      block.textContent = text.replaceAll("-", "‑");
      node.appendChild(block);
    }
    return node;
  }

  // Fit at the user's relative sizes. Each block can move inside its share
  // of the spare space without touching a neighbouring line or leaving the stage.
  function fit(node) {
    const width = node.clientWidth, height = node.clientHeight;
    if (!width || !height) return;
    const blocks = languages.map(l => $(".mj-lyrics-" + l, node));
    const ratios = [layout.ar.font === "Scheherazade New" ? 1.55 : 1.83, 1, .9];
    blocks.forEach((block, i) => {
      const p = layout[languages[i]];
      block.style.fontFamily = '"' + p.font + '", serif';
      block.style.fontSize = ratios[i] * p.size / 100 + "em";
      block.style.order = p.order;
      block.style.maxWidth = 100 - Math.abs(p.offset) * .15 + "%";
    });
    const cue = node.classList.contains("mj-response");
    let lo = 0, hi = cue ? Math.min(width / (width > height ? 16 : 10), height / 8) :
      Math.min(Math.max(width / 20, Math.min(width / 11, height / 14)), height / 9.5);
    for (let i = 0; i < 10; i++) {
      const mid = (lo + hi) / 2;
      node.style.fontSize = mid + "px";
      const used = blocks.reduce((sum, b) => sum + b.offsetHeight, 0);
      if (used > height * .89 || blocks.some(b => b.scrollWidth > b.clientWidth + 1)) hi = mid;
      else lo = mid;
    }
    node.style.fontSize = lo + "px";
    const gap = (height - blocks.reduce((s, b) => s + b.offsetHeight, 0)) / 4;
    blocks.forEach((block, i) => {
      const p = layout[languages[i]];
      const x = (width - block.offsetWidth) * p.offset / 200;
      const y = gap * .44 * p.lift / 100;
      block.style.transform = `translate(${x}px,${y}px)`;
    });
  }

  return { bind, stop, slide, fit, toggle, response, slides };
})();

// A low-resolution canvas, enlarged with nearest-neighbour sampling. Paint
// the detailed scenery once per resize, then animate at 12 frames per second.
const NasheedLandscape = (() => {
  let timer;
  function stop() {
    clearInterval(timer);
    timer = null;
    $("#mjSky").hidden = true;
  }

  function start(name, motion) {
    stop();
    const canvas = $("#mjSky");
    canvas.hidden = false;
    const view = canvas.getContext("2d", { alpha: false });
    if (!view) return;
    const w = canvas.width = Math.max(105, Math.round(270 * innerWidth / innerHeight));
    const h = canvas.height = 270;
    const compact = w < 330;
    const guidance = name === "guidance", spring = name === "spring";
    const balm = name === "balm", dawn = name === "dawn";
    const moon = name === "moon", cradle = name === "cradle", water = name === "fountain" || spring;
    const garden = name === "blossoms", najaf = name === "najaf";
    let seed = 12347;
    const random = n => ((seed = seed * 16807 % 2147483647) / 2147483647) * n | 0;
    const { sin, cos, sqrt, PI, round } = Math;
    const layer = document.createElement("canvas");
    layer.width = w; layer.height = h;
    let ctx = layer.getContext("2d");
    function rect(x, y, a, b, color) {
      ctx.fillStyle = color;
      ctx.fillRect(round(x), round(y), round(a), round(b));
    }
    function oval(x, y, rx, ry, color) {
      for (let i = -ry; i <= ry; i++) {
        const dx = Math.floor(rx * sqrt(1 - (i / ry) ** 2));
        rect(x - dx, y + i, dx * 2 + 1, 1, color);
      }
    }
    function glow(x, y, r, color) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color + "a0"); g.addColorStop(1, color + "00");
      rect(x - r, y - r, 2 * r, 2 * r, g);
    }
    function line(x, y, u, v, c, size = 1) {
      const steps = Math.ceil(Math.hypot(u - x, v - y)) || 1;
      for (let i = 0; i <= steps; i++) rect(x + (u-x)*i/steps, y + (v-y)*i/steps, size, size, c);
    }

    const palettes = {
      guidance: ["#080e30", "#172747", "#41558c", "#ffbc73"],
      spring: ["#031c30", "#063344", "#0d7877", "#83d2af"],
      balm: ["#100f2e", "#302344", "#83526c", "#ffb785"],
      dawn: ["#0c1a31", "#243554", "#925267", "#ffca72"],
      najaf: ["#061928", "#102f37", "#375056", "#e5a258"],
      moon: ["#070e30", "#102445", "#185284", "#f5a272"],
      cradle: ["#0b1233", "#211c46", "#5d467a", "#ef9c81"],
      fountain: ["#031730", "#072f40", "#086264", "#64b696"],
      blossoms: ["#140e35", "#272048", "#764368", "#f5a16a"]
    };
    const sky = ctx.createLinearGradient(0, 0, 0, 260);
    [0, .64, .9, 1].forEach((t,i) => sky.addColorStop(t, palettes[name][i]));
    rect(0, 0, w, h, sky);
    // Soft points of light, each a single pixel.
    for (let i = 0; i < w * .55; i++) {
      const x = random(w);
      rect(x, random(222), 1, 1, x < .18*w || x > .82*w ? "#ffe7ae6e" : "#9cd5ff2b");
    }
    const mx = w - (compact ? 14 : 42), my = compact ? 16 : 51;
    if (moon || cradle) {
      const r = compact ? 10 : moon ? 23 : 13;
      glow(mx, my, r*3, "#e79653");
      oval(mx, my, r+2, r+2, "#ffc57637");
      oval(mx, my, r, r, "#ffc979");
      oval(mx-1, my-1, r-1, r-1, "#fff5ba");
      for (let i = 0; i < r * 4; i++) {
        const a = random(628)/100, d = random(r-3);
        rect(mx+cos(a)*d, my+sin(a)*d, random(4)+1, 1+random(2), "#efad5e50");
      }
    }
    if (dawn) {
      const x = w - (compact ? 18 : 44);
      glow(x, 222, 60, "#ff9242");
      oval(x, 222, 18, 18, "#ffcf78");
      oval(x, 222, 15, 15, "#ffeba3");
    }
    // Layered ridgelines and the old town.
    for (let i = 0; i < 3; i++) {
      let noise = 0;
      for (let x = 0; x < w; x++) {
        noise = noise*.94 + random(3)-1;
        const y = 236 + 7*i + sin(x*.039+i)*5 + sin(x*.105)*2 + noise - 16*(2*x/w-1)**4;
        rect(x, y, 1, 60, ["#342e5c92", "#162747ba", "#0c1a34"][i]);
      }
    }
    const lights = [];
    function house(x, y, width, shade) {
      rect(x, y, width, h-y, shade);
      rect(x-1, y, width+2, 1, "#a87566");
      rect(x, y+1, width, 1, "#5a424c");
      for (let j = 2; j < width-1; j+=4) {
        if (random(3)) {
          rect(x+j, y+4, 2, 3, "#cb6737");
          rect(x+j, y+4, 1, 2, "#ffe893");
          if (random(2)) lights.push([x+j, y+5, 4]);
        }
      }
    }
    for (let i = 0; i < 2; i++) {
      for (let x = -4; x < w;) {
        const width = 7 + random(15);
        house(x, 247 + i*8 + random(10) - 18*(2*x/w-1)**4, width, i ? "#10162d" : "#252440");
        x += width - 1;
      }
    }

    function dome(x, y, r, gold) {
      house(x-r, y, r*2, "#144358");
      const colors = gold ? ["#7e361a","#d17a26","#ffbe45","#ffdb6c","#fff1a6"] :
        ["#0b253d","#115864","#1a8a89","#43b1aa","#82d9bd"];
      for (let i = 0; i < r; i++) {
        const a = round(r*cos(i*PI/(2*r)));
        rect(x-a, y-i, 2*a+1, 1, colors[0]);
        for (let j = 1; j < 5; j++) rect(x-a*.94 + j*a*.1, y-i, a*(1.93-j*.39), 1, colors[j]);
      }
      rect(x, y-r-5, 1, 6, "#ffcf6c");
      for (let i = -r+2; i < r; i+=4) {
        rect(x+i,y+12,3,25,"#0b2c41");
        rect(x+i,y+13,2,3,"#236b76");
      }
      rect(x-r-1, y, r*2+3, 2, "#ca8035");
      rect(x-r, y+2, r*2, 1, "#ffe999");
      for (let i = x-r+2; i < x+r-1; i+=4) {
        rect(i, y+5, 2, 7, "#ef9e40"); rect(i, y+6, 1, 5, "#ffe6a3");
      }
    }
    function tower(x, y) {
      rect(x-2, y, 5, h-y, "#9a502c");
      rect(x-1, y, 2, h-y, "#f8b457");
      rect(x, y-8, 1, 8, "#edbe6a");
      oval(x, y, 3, 5, "#e49636");
      rect(x-1, y-3, 1, 4, "#fff0ae");
      rect(x-4, y+9, 9, 2, "#794633");
      rect(x-4, y+8, 9, 1, "#ffd078");
      rect(x-2, y+13, 5, 4, "#16757a");
      rect(x-3, y+27, 7, 2, "#efb85b");
      rect(x-2, y+29, 5, 3, "#16757a");
      glow(x, y, 9, "#ffb842");
    }
    const shrineY = compact ? 258 : 234;
    if (najaf) {
      glow(w-35, shrineY-12, 42, "#d17c28");
      tower(w-9, shrineY-27);
      tower(w-61, shrineY-27);
      dome(w-35, shrineY, 20, true);
      rect(w-35, shrineY-36, 1, 16, "#ffd582");
    }
    if (moon || garden || guidance || balm) {
      const y = compact ? 254 : garden || guidance ? 223 : 232;
      tower(w-10, y-27);
      if (!compact) tower(w-65, y-16);
      if (garden || guidance) dome(w-49, y-3, 13, true);
      dome(w-29, y, 15, garden || guidance || balm);
    }

    function palm(x, y, size) {
      const px = x + size*.12, py = y-size;
      for (let a = 0; a < size; a++) {
        const bx = x + size*.12*(a/size)**2;
        rect(bx, y-a, 5, 1, "#100f22");
        rect(bx+4, y-a, 1, 1, a%4 ? "#8f5038" : "#3d252f");
      }
      for (let f = 0; f < 13; f++) {
        const dx = (f%2 ? 1 : -1) * (.16 + random(46)/100)*size;
        const dy = (random(55)/100-.36)*size;
        const col = ["#061327","#02323a","#105049"][f%3];
        for (let j = 0; j < 36; j++) {
          const t = j/36, u = px + dx*t, v = py + dy*t - size*.17*sin(t*PI);
          line(u,v,u+dx*.14,v+size*.12*sin(t*PI)+2,col);
          rect(u, v, 2, 1, "#287065");
        }
      }
    }
    if (moon || (water && !spring) || najaf || dawn) {
      palm(1, 269, compact ? 40 : 95);
      palm(compact ? 23 : 46, 267, compact ? 20 : 44);
    }

    function lantern(x, y) {
      rect(x, 0, 1, y, "#b37a46");
      oval(x, y, 5, 6, "#aa662f");
      rect(x-5, y, 11, 15, "#713c29");
      rect(x-4, y+1, 9, 12, "#ffae36");
      rect(x-2, y+2, 5, 10, "#fff6b1");
      rect(x-6, y-1, 13, 2, "#edb14e");
      rect(x-6, y+14, 13, 2, "#edb14e");
      rect(x-1, y+16, 3, 4, "#d5913b");
      lights.push([x, y+7, 24]);
    }
    if (cradle || guidance || (water && !spring)) {
      lantern(compact ? 9 : 23, 52);
      if (!compact) lantern(47, 26);
    }
    if (cradle) {
      // Carved wooden cradle, green silk cover and curved runners.
      rect(0, 251, w, 19, "#372538");
      rect(0, 251, w, 2, "#ba8060");
      const y = compact ? 242 : 224;
      for (const x of [12, 62]) {
        rect(x, y-8, 4, 31, "#833e26");
        rect(x, y-8, 1, 31, "#ffb65a");
        oval(x+1, y-9, 3, 3, "#cd7932");
      }
      for (let i = 0; i < 7; i++) rect(18+i*6, y, 3, 14, "#a95229");
      for (const j of [0, 13]) {
        rect(12, y+j, 53, 4, "#723622");
        rect(12, y+j, 53, 1, "#f2a349");
      }
      for (let i = 0; i < 68; i++) {
        const v = y+24-((i-34)/12)**2;
        rect(5+i,v,1,3,"#934824"); rect(5+i,v,1,1,"#ffc266");
      }
      for (let i = 0; i < 26; i++) {
        const dy = sin(i/7)*2;
        rect(32+i, y-2+dy, 1, 19, ["#076057","#0e7865","#0e7865","#04836a","#04493e"][i%5]);
        rect(32+i, y+16+dy, 1, i%3 ? 1 : 3, "#ffd576");
      }
    }
    if (water) {
      rect(0, 249, w, 21, "#093457");
      const x = w - (compact ? 16 : 36);
      for (const [y, radius] of [[249, 33], [225, 22], [204, 12]]) {
        rect(x-4,y-20,9,21,"#147781");
        rect(x-3,y-20,2,21,"#61c4b6");
        oval(x,y+1,radius,6,"#b58a45");
        oval(x,y,radius,5,"#2bb7bf");
        oval(x,y,radius-2,3,"#174f78");
        rect(x-radius+4,y+4,radius*2-8,1,"#ffe0a1");
      }
      oval(x,182,3,5,"#ebbd6c");
    }
    if (garden || cradle || balm || spring) {
      const bark = "#241527";
      if (garden) {
        for (let y = 0; y < h; y++) {
          const dx = sin(y/35)*9;
          rect(dx-15,y,24,1,bark);
          rect(dx+9,y,2,1,"#7f4453");
        }
      }
      for (let i = 0; i < 35; i++) {
        const x = random(compact ? 24 : 106), y = random(24)+Math.floor(70*Math.exp(-x/23))-12;
        line(-2,52,x,y,bark,3);
        for (let j = 0; j < 24; j++) {
          const u = x + random(26)-13, v = y+random(16)-8;
          rect(u,v,4,3,garden ? "#763759" : "#10504a");
          rect(u,v-1,3,2,garden ? "#dc7891" : "#45835d");
          if (!random(3)) rect(u,v-2,2,2,garden ? "#ffdac0" : "#fff6cb");
        }
      }
    }
    // Render a dark, quiet centre behind the text, even on narrow displays.
    const shade = ctx.createRadialGradient(w/2, 128, 0, w/2, 128, w*.52);
    shade.addColorStop(0, "#02092550"); shade.addColorStop(.7, "#02092548"); shade.addColorStop(1, "#02092500");
    rect(0, 0, w, h, shade);
    const particles = Array.from({length: 38}, () => [random(w), random(270), random(20)]);
    ctx = view;
    function draw() {
      const t = performance.now()/1000;
      ctx.drawImage(layer, 0, 0);
      lights.forEach(([x,y,r], i) => {
        if (r === 4 && (y > 258 || (water && y >= 249) || (cradle && (x < 70 || y >= 251)) ||
            ((moon || garden || najaf || guidance || balm) && x > w - 68))) return;
        glow(x,y,r*(1+.18*sin(t*1.8+i)),"#ff9f35");
      });
      if (najaf) {
        // A green banner ripples over the gold dome.
        for (let i = 1; i <= 16; i++) {
          const y = shrineY-36 + sin(i*.5-t*2)*i*.12;
          rect(w-35-i, y, 1, 7, i%8 < 4 ? "#0e9568" : "#077759");
          rect(w-35-i, y, 1, 1, "#68d79c");
        }
      }
      if (moon || cradle || najaf || guidance || dawn) {
        for (let i = 0; i < 8; i++) {
          const x = w - ((i*63+t*(1+i%3)) % (w+75));
          const y = 65 + i%4*36;
          ctx.globalAlpha = .045 + .18 * Math.max(0, Math.min(1, (Math.abs((x+30)/w-.5)-.29)*7));
          for (let j = 0; j < 6; j++) {
            const r = 2 + (i+j*5)%6;
            oval(x+j*9, y-r, r*2, r, "#5995bd");
          }
          rect(x-6, y, 64, 1, "#93bacc");
        }
        ctx.globalAlpha = 1;
      }
      particles.forEach(([a,b,c], i) => {
        if (water) {
          const x = w-(compact ? 16 : 36), s = i%2 ? 1 : -1;
          const p = (b/270+t*.77)%1;
          const top = i%4 < 2;
          rect(x+s*((top?10:19)+7*p), (top?206:227)+19*p*p, 1, 3, "#88efe2");
          rect((a+t*(c%4+1))%w,249+b%21,2+c%7,1,"#50bfc79c");
        } else if (garden || cradle || balm) {
          const y = (b + t*(4+c*.24)) % 270;
          const x = (a%Math.max(24, w*.18)) + 10*sin(t*.6+c) + y*.12;
          rect(i%5 ? x : w-x, y, 1+round(1+sin(t+c)), 2, garden ? "#ffafbfad" : "#fff1c487");
        } else {
          rect(a+sin(t*.4+c)*4,220+b%50+sin(t*.8+b)*3,1,1,"#ffda83bb");
        }
      });
    }
    draw();
    if (motion) timer = setInterval(draw, 1000/12);
  }
  return { start, stop, get running() { return !!timer; } };
})();
