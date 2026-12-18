
const track = document.querySelector('.work-track');
const projects = Array.from(track.querySelectorAll('.work-entry'));
const controls = document.querySelector('.work-controls');
const buttons = Array.from(controls.querySelectorAll('button'));
const counter = document.querySelector('#work-counter');
const motionToggle = document.querySelector('#motion-toggle');
const motionPreference = new URLSearchParams(location.search).get('motion');
let savedMotion;
try {
  savedMotion = localStorage.getItem('portfolio-motion');
} catch {}
const preferredMotion = motionPreference === 'on' || motionPreference === 'off'
  ? motionPreference : savedMotion;

function motionIsEnabled() {
  return motionToggle.getAttribute('aria-pressed') === 'true';
}

function setMotion(enabled) {
  motionToggle.setAttribute('aria-pressed', String(enabled));
  document.documentElement.dataset.motion = enabled ? 'on' : 'off';
  document.dispatchEvent(new Event('portfolio-motion'));
}
setMotion(preferredMotion !== 'off');
motionToggle.hidden = false;
motionToggle.addEventListener('click', () => {
  const enabled = !motionIsEnabled();
  savedMotion = enabled ? 'on' : 'off';
  try {
    localStorage.setItem('portfolio-motion', savedMotion);
  } catch {}
  setMotion(enabled);
  if (motionPreference) {
    const url = new URL(location.href);
    url.searchParams.delete('motion');
    history.replaceState(history.state, '', url);
  }
});
const personalFilm = document.querySelector('#personal-film');
const screenPanel = document.querySelector('.film-screen');
const journey = document.querySelector('#journey');
let playRequested = false;
function updatePersonalFilm() {
  const screen = screenPanel.getBoundingClientRect();
  const visibleHeight = Math.min(innerHeight, journey.getBoundingClientRect().top, screen.bottom) - Math.max(screen.top, 0);
  const shouldPlay = motionIsEnabled() && !document.hidden && visibleHeight > screen.height * .3;
  if (shouldPlay === playRequested) return;
  playRequested = shouldPlay;
  if (shouldPlay) personalFilm.play().catch(() => {});
  else personalFilm.pause();
}
document.addEventListener('portfolio-motion', () => {
  if (!motionIsEnabled()) personalFilm.pause();
  updatePersonalFilm();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) personalFilm.pause();
  updatePersonalFilm();
});
window.addEventListener('scroll', updatePersonalFilm, {passive:true});
window.addEventListener('resize', updatePersonalFilm);
updatePersonalFilm();

// Extend the edges of the widescreen footage into the available viewport.
const edges = document.createElement('canvas');
edges.width = 12;
edges.height = 7;
const sampler = edges.getContext('2d', {willReadFrequently:true});
function matchFilmEdges() {
  if (personalFilm.readyState < 2) return;
  sampler.drawImage(personalFilm, 0, 0, edges.width, edges.height);
  const [r,g,b] = sampler.getImageData(1,0,1,1).data;
  screenPanel.style.backgroundColor = 'rgb(' + [r,g,b].join(',') + ')';
}
personalFilm.addEventListener('timeupdate', matchFilmEdges);
personalFilm.addEventListener('loadeddata', matchFilmEdges);

const films = document.querySelectorAll('.tide');
const inView = new Set();
function updateFilms() {
  for (const film of films) {
    if (motionIsEnabled() && !document.hidden && inView.has(film)) {
      film.muted = true;
      film.play().catch(() => {});
    } else {
      film.pause();
    }
  }
}
const filmObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) inView.add(entry.target);
    else inView.delete(entry.target);
  }
  updateFilms();
});
films.forEach(film => filmObserver.observe(film));
document.addEventListener('visibilitychange', updateFilms);
document.addEventListener('portfolio-motion', updateFilms);

let current = 0;
let workSettled;

function updateProject(index) {
  if (index !== current && window.gsap && motionIsEnabled()) {
    gsap.fromTo(projects[index].querySelectorAll('h3,div,.project-mark'),
      {y:24, opacity:.1}, {y:0,opacity:1,duration:.66,stagger:.065,ease:'power3.out',overwrite:true});
  }
  current = index;
  counter.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(projects.length).padStart(2, '0');
  buttons[0].disabled = index === 0;
  buttons[1].disabled = index === projects.length - 1;
  for (const [position, project] of projects.entries()) {
    project.inert = position !== index;
  }
}

function goToProject(index, smooth = true) {
  const project = projects[index];
  if (!project) return;
  updateProject(index);
  track.scrollTo({
    left: project.offsetLeft - projects[0].offsetLeft,
    behavior: smooth && motionIsEnabled() ? 'smooth' : 'instant',
  });
}

controls.hidden = false;
updateProject(0);
track.tabIndex = 0;
for (const button of buttons) button.addEventListener('click', () => goToProject(current + Number(button.dataset.step)));
track.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  goToProject(current + (event.key === 'ArrowLeft' ? -1 : 1));
});
track.addEventListener('scroll', () => {
  clearTimeout(workSettled);
  workSettled = setTimeout(() => {
    let nearest = 0;
    for (let i = 1; i < projects.length; i++) {
      const offset = projects[i].offsetLeft - projects[0].offsetLeft;
      if (Math.abs(track.scrollLeft - offset) < Math.abs(track.scrollLeft - (projects[nearest].offsetLeft - projects[0].offsetLeft))) nearest = i;
    }
    if (nearest !== current) updateProject(nearest);
  }, 120);
}, { passive: true });

function followProjectHash() {
  const hash = location.hash === '#falcon' ? '#talent-manager' : location.hash;
  const index = projects.findIndex(project => '#' + project.id === hash);
  if (index < 0) return;
  goToProject(index, false);
  document.querySelector('#work').scrollIntoView({ behavior: 'instant', block: 'start' });
}
window.addEventListener('hashchange', followProjectHash);
window.addEventListener('load', followProjectHash, { once: true });

const chapterLinks = Array.from(document.querySelectorAll('.journey-nav a'));
const sectionLinks = Array.from(document.querySelectorAll('header nav a'));
let navigationFrame = 0;
function updateNavigation(links, line, first = null) {
  let currentLink = first;
  for (const link of links) {
    if (document.querySelector(link.hash).getBoundingClientRect().top <= line) currentLink = link;
  }
  for (const link of links) {
    if (link === currentLink) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
function refreshNavigation() {
  navigationFrame = 0;
  updateNavigation(chapterLinks, innerHeight * .43, chapterLinks[0]);
  updateNavigation(sectionLinks, innerHeight * .35);
}
function scheduleNavigation() {
  if (!navigationFrame) navigationFrame = requestAnimationFrame(refreshNavigation);
}
window.addEventListener('scroll', scheduleNavigation, { passive: true });
window.addEventListener('resize', scheduleNavigation);
refreshNavigation();

const copy = document.querySelector('#copy');
const email = document.querySelector('#email');
const status = document.querySelector('#status');
let notice;
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(email.textContent);
    status.textContent = 'Email copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = 'Email selected for copying';
  }
  clearTimeout(notice);
  notice = setTimeout(() => { status.textContent = ''; }, 2200);
});
const menu = document.querySelector('#menu');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close' : 'Menu';
}
menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

const grain = document.createElement('canvas');
grain.width = grain.height = 180;
const paint = grain.getContext('2d');
const pixels = paint.createImageData(180, 180);
for (let i = 0; i < pixels.data.length; i += 4) {
  pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = Math.random() * 255;
  pixels.data[i+3] = Math.random() * 230;
}
paint.putImageData(pixels, 0, 0);
document.body.style.setProperty('--grain', 'url(' + grain.toDataURL() + ')');

// Render a single chrome surface and share its frame between the two scenes.
const pose = {pitch:0, yaw:0, roll:0};
function startChrome() {
  const screens = [...document.querySelectorAll('.stage canvas')];
  const surface = document.createElement('canvas');
  surface.width = surface.height = 900;
  const gl = surface.getContext('webgl', { antialias: true, alpha: true });
  if (!gl) {
    screens.forEach(screen => screen.classList.add('fallback'));
    return;
  }
  const model = sculpture();
  const { V, I } = model.mesh();
  const program = gl.createProgram();
  function shader(type, code) {
    const part = gl.createShader(type);
    gl.shaderSource(part, code);
    gl.compileShader(part);
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(part));
    gl.attachShader(program, part);
  }
  shader(gl.VERTEX_SHADER, `
    attribute vec3 position, normal;
    attribute float shade;
    uniform mat3 turn;
    varying vec3 n;
    varying float ao;
    void main(){
      vec3 p = turn * position;
      gl_Position = vec4(p.xy * .42, -p.z * .25, 1.0);
      n = turn * normal;
      ao = shade;
    }`);
  shader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    uniform sampler2D studio;
    varying vec3 n;
    varying float ao;
    void main(){
      vec3 N = normalize(n);
      float light = texture2D(studio, .5 + .499 * N.xy).g;
      float edge = pow(1.0 - abs(N.z), 4.0);
      float metal = (.034 + 1.25 * pow(light, 2.7)) * ao + .72 * edge;
      gl_FragColor = vec4(vec3(metal), 1.0);
    }`);
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW);
  for (const [name, size, offset] of [['position',3,0],['normal',3,12],['shade',1,24]]) {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 28, offset);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, model.studio(512));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const turn = gl.getUniformLocation(program, 'turn');
  const visible = new Set();
  let frame = 0;
  function render(time) {
    frame = 0;
    const t = !motionIsEnabled() ? 0 : time * .00068 + pose.roll;
    gl.uniformMatrix3fv(turn, false, model.axes(.32 + .47*Math.sin(t) + pose.pitch, t + pose.yaw, .2*t));
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_SHORT, 0);
    for (const screen of visible) {
      const ctx = screen.getContext('2d');
      ctx.clearRect(0, 0, 900, 900);
      ctx.drawImage(surface, 0, 0);
    }
    if (motionIsEnabled() && visible.size) frame = requestAnimationFrame(render);
  }
  function refresh() {
    if (!frame && visible.size) frame = requestAnimationFrame(render);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    refresh();
  });
  screens.forEach(screen => observer.observe(screen));

  document.addEventListener('portfolio-motion', refresh);
}
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  let motionContext;
  let playedIntro = false;
  function configureMotion() {
    motionContext?.revert();
    motionContext = motionIsEnabled() ? gsap.context(animatePage) : undefined;
  }
  function animatePage() {
    const hero = document.querySelector('.hero');

    if (!playedIntro && !location.hash && scrollY < 5) {
      playedIntro = true;
      document.body.classList.add('motion');
      gsap.timeline({defaults:{ease:'power3.out'}})
        .from('.opening img', {scale:.84, duration:1.28})
        .to('.opening', {clipPath:'inset(0 0 100% 0)', autoAlpha:0, duration:.62, ease:'power3.inOut'})
        .from('.hero canvas', {scale:.52, rotation:-42, opacity:0, duration:1.35}, 1.25)
        .from(['.lead h1','.lead p','header','.header-actions','.read-story'], {
          y:18, opacity:0, stagger:.08, duration:.72
        }, 1.42);
    }
    const yaw = gsap.quickTo(pose, 'yaw', {duration:1.2, ease:'power3.out'});
    const pitch = gsap.quickTo(pose, 'pitch', {duration:1.2, ease:'power3.out'});
    function follow(event) {
      if (event.pointerType !== 'mouse') return;
      yaw((event.clientX / innerWidth - .5) * .8);
      pitch((event.clientY / innerHeight - .5) * .55);
    }
    hero.addEventListener('pointermove', follow);
    gsap.timeline({scrollTrigger:{trigger:hero,start:'top top',end:'55% top',scrub:.65}})
      .to(pose,{roll:1.8,ease:'none'},0)
      .to('.hero .stage',{yPercent:24,opacity:0,ease:'none'},0)
      .to('.hero video',{scale:1.3,ease:'none'},0);
    gsap.fromTo(screenPanel, {
      scale: innerWidth < 720 ? .84 : .64, borderRadius: '18px'
    }, {
      scale: 1, borderRadius: '0px', ease:'none',
      scrollTrigger:{trigger:'.film-scroll',start:'top bottom',end:'top top',scrub:.35}
    });
    gsap.to(personalFilm, {
      scale:.94, opacity:.32, ease:'none',
      scrollTrigger:{trigger:journey,start:'top bottom',end:'top top',scrub:.3}
    });
    for (const item of document.querySelectorAll('.journey-entry h3,.page h2,footer h2')) {
      gsap.from(item,{y:70,opacity:.1,clipPath:'inset(0 0 100% 0)',duration:.86,ease:'power3.out',
        scrollTrigger:{trigger:item,start:'top 89%',once:true}});
    }
    for (const chapter of document.querySelectorAll('.journey-entry')) {
      gsap.from(chapter.querySelectorAll('p:not(.eyebrow)'), {y:32,opacity:0,stagger:.12,duration:.8,
        ease:'power3.out',scrollTrigger:{trigger:chapter,start:'top 78%',once:true}});
    }
    gsap.from('.story',{y:20,opacity:0,stagger:.09,duration:.65,
      scrollTrigger:{trigger:'#writing',start:'top 78%',once:true}});
    gsap.from('.work-frame',{clipPath:'inset(0 12%)',ease:'none',
      scrollTrigger:{trigger:'.work-frame',start:'top 95%',end:'top 39%',scrub:.4}});
    gsap.from('footer canvas',{scale:.55,rotation:32,
      scrollTrigger:{trigger:'footer',start:'top bottom',end:'bottom bottom',scrub:.6}});
    return () => {
      document.body.classList.remove('motion');
      hero.removeEventListener('pointermove', follow);
      Object.assign(pose,{pitch:0,yaw:0,roll:0});
    };
  }
  document.addEventListener('portfolio-motion', configureMotion);
  configureMotion();
}
try {
  startChrome();
} catch {
  document.querySelectorAll('.stage canvas').forEach(canvas => canvas.classList.add('fallback'));
}
