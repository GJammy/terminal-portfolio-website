// lewis³: two terminals built from one engine.
// The left pane runs SITE.leftPane and ends; the right pane runs SITE.rightPane and then takes commands.
// All content and tunable numbers live in config.js.
{
  const SITE = window.SITE;
  const {cube: CUBE, pathfind: PF, timing: T} = SITE;

  const $ = id => document.getElementById(id);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const sleep = ms => new Promise(r => setTimeout(r, reduceMotion ? 0 : ms));
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  // ---------- photo: dithered to the theme's colours, drawn into every .pic canvas ----------
  const PX = SITE.photoPixels;
  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];   // 4×4 ordered-dither matrix
  const master = el('canvas', {width: PX, height: PX});
  const mx = master.getContext('2d');

  const cssRgb = v => {                         // resolve a CSS colour variable to [r, g, b]
    const probe = el('i', {hidden: true});
    probe.style.color = `var(${v})`;
    document.body.append(probe);
    const rgb = getComputedStyle(probe).color.match(/\d+/g).slice(0, 3).map(Number);
    probe.remove();
    return rgb;
  };
  const paintPics = () => document.querySelectorAll('canvas.pic').forEach(c => c.getContext('2d').drawImage(master, 0, 0));

  function dither() {
    const on = cssRgb('--g'), off = cssRgb('--bg');
    const img = mx.getImageData(0, 0, PX, PX), a = img.data;
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
      const p = (y * PX + x) * 4;
      const lum = (0.3 * a[p] + 0.59 * a[p + 1] + 0.11 * a[p + 2]) / 255;
      const c = lum > (BAYER[y % 4][x % 4] + 0.5) / 16 ? on : off;
      a.set([...c, 255], p);
    }
    mx.putImageData(img, 0, 0);
    paintPics();
  }

  function drawPlaceholder() {                 // a lit head-and-shoulders, until photo.jpg loads
    const u = PX / 96;
    const bg = mx.createLinearGradient(0, 0, PX, PX);
    bg.addColorStop(0, '#666'); bg.addColorStop(1, '#111');
    mx.fillStyle = bg; mx.fillRect(0, 0, PX, PX);
    const face = mx.createRadialGradient(42 * u, 34 * u, 4 * u, 48 * u, 40 * u, 24 * u);
    face.addColorStop(0, '#fff'); face.addColorStop(1, '#888');
    mx.fillStyle = face; mx.beginPath(); mx.arc(48 * u, 40 * u, 20 * u, 0, 2 * Math.PI); mx.fill();
    mx.fillStyle = '#bbb'; mx.beginPath(); mx.ellipse(48 * u, 100 * u, 38 * u, 36 * u, 0, Math.PI, 0); mx.fill();
    dither();
  }

  drawPlaceholder();
  const photo = new Image();
  photo.onload = () => {
    const s = Math.min(photo.width, photo.height);   // centre-crop to a square
    mx.drawImage(photo, (photo.width - s) / 2, (photo.height - s) / 2, s, s, 0, 0, PX, PX);
    dither();
  };
  photo.src = SITE.photo;

  // ---------- one terminal engine ----------
  const STICK_PX = 40;   // follow new output unless scrolled further than this from the bottom

  function makeTerm(pane) {
    const scr = pane.querySelector('.scr'), log = pane.querySelector('.log');
    let stick = true;
    scr.addEventListener('scroll', () => { stick = scr.scrollHeight - scr.scrollTop - scr.clientHeight < STICK_PX; });
    const t = {
      log, scr,
      down: () => { if (stick) scr.scrollTop = scr.scrollHeight; },
      add: node => { log.append(node); t.down(); return node; },
      text: (s, className = '') => t.add(el('p', {className, textContent: s})),
      html: (h, tag = 'div') => t.add(el(tag, {innerHTML: h})),   // only for markup this file builds
      echo: s => t.add(el('p', {className: 'echo'}, el('span', {className: 'ps', textContent: SITE.prompt}), s))
    };
    return t;
  }

  // ---------- lewis.py ----------
  const CODE = [
    '# lewis.py',
    'import sys',
    `n = int(sys.argv[1]) if len(sys.argv) > 1 else ${CUBE.defaultN}`,
    'for i in range(n):',
    '    for j in range(n):',
    '        for k in range(n):',
    `            print("${CUBE.word}")`
  ];
  const KEYWORDS = /\b(import|for|in|range|print|if|else|int|len)\b/g;
  const highlight = line => esc(line).replace(KEYWORDS, '<span class="kw">$1</span>');
  const listing = (t, lines) => t.html(lines.map(highlight).join('\n'), 'pre');
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 'es'}`;

  async function runCube(t, n, job) {
    n = Math.max(1, Math.min(CUBE.maxN, n | 0 || CUBE.defaultN));
    const ops = n ** 3;
    if (n >= CUBE.warnAt) {
      t.text(`warning: n³ = ${ops}. this could take a while. ctrl+c to give up.`, 'warn');
      await sleep(T.warnPauseMs);
      if (!job.live()) return;
    }
    const glyph = n <= CUBE.fullWordUpTo ? CUBE.word : n <= CUBE.letterUpTo ? CUBE.word[0] : '█';
    const out = t.html(Array.from({length: n}, (_, i) =>
      `<div class="blk"><p>i=${i}</p><div class="cells" style="--n:${n}">${`<i>${esc(glyph)}</i>`.repeat(n * n)}</div></div>`).join(''));
    out.className = 'out3' + (n > CUBE.letterUpTo ? ' big' : '');
    const cells = [...out.querySelectorAll('.cells')].map(c => [...c.children]);
    const stat = t.text('');

    const perPrint = CUBE.printBudgetMs / n;
    const batch = Math.max(1, Math.ceil(T.frameMs / perPrint));   // several prints per frame when they're fast
    const started = performance.now();
    let count = 0, prev = null;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
      if (!job.live()) { prev?.classList.remove('now'); return; }
      const cell = cells[i][j * n + k];
      prev?.classList.remove('now');
      cell.classList.add('lit', 'now');
      prev = cell;
      if (++count % batch === 0 || count === ops) {
        stat.textContent = `i=${i} j=${j} k=${k}   ops ${count}/${ops}   O(n³)`;
        await sleep(perPrint * batch);
      }
    }
    prev?.classList.remove('now');
    const secs = ((performance.now() - started) / 1000).toFixed(2);
    stat.textContent = `${plural(ops, CUBE.word)} printed in ${secs}s. try: python3 lewis.py ${Math.min(CUBE.maxN, n + 3)}`;
  }

  // ---------- pathfind: tap to build walls, breadth-first search finds the way from L to @ ----------
  function pathfind(t) {
    t.log.querySelectorAll('.pf').forEach(g => g.classList.add('old'));   // only the newest grid is playable
    const N = PF.size, START = 0, END = N * N - 1;
    const wall = new Set();
    let run = 0, best = 0;   // run: bumped on each re-solve so an older animation stops

    const neighbours = c => {
      const x = c % N, y = Math.floor(c / N), out = [];
      if (x + 1 < N) out.push(c + 1);
      if (y + 1 < N) out.push(c + N);
      if (x > 0) out.push(c - 1);
      if (y > 0) out.push(c - N);
      return out;
    };
    const bfs = () => {
      const from = new Map([[START, -1]]), queue = [START], order = [];
      for (let head = 0; head < queue.length; head++) {   // index, not shift(): O(1) dequeue
        const c = queue[head];
        if (c === END) break;
        order.push(c);
        for (const n of neighbours(c)) if (!wall.has(n) && !from.has(n)) { from.set(n, c); queue.push(n); }
      }
      return {from, order};
    };

    do {                                                   // random walls, but always solvable
      wall.clear();
      while (wall.size < PF.walls) {
        const c = Math.floor(Math.random() * N * N);
        if (c !== START && c !== END) wall.add(c);
      }
    } while (!bfs().from.has(END));

    t.text(`tap cells to build or remove walls. make ${SITE.name} walk as far as you can to reach your inbox.`, 'dim');
    const grid = t.html(Array.from({length: N * N}, (_, i) =>
      `<button data-i="${i}" aria-label="cell ${i % N + 1}, ${Math.floor(i / N) + 1}"></button>`).join(''));
    grid.className = 'pf';
    grid.style.setProperty('--cols', N);
    const cells = [...grid.children];
    const stat = t.text('');
    const mark = (c, cls, ch) => { cells[c].className = cls; cells[c].textContent = ch; };

    async function solve() {
      const id = ++run;
      cells.forEach((_, c) => wall.has(c) ? mark(c, 'w', '#') : mark(c, '', '.'));
      mark(START, 's', SITE.name[0].toUpperCase());
      mark(END, 'e', '@');
      const {from, order} = bfs();
      for (const c of order) {
        if (c !== START) mark(c, 'x', '·');
        await sleep(PF.exploreMs);
        if (id !== run) return;
      }
      if (!from.has(END)) {
        stat.textContent = `explored ${order.length} cells. no path: ${SITE.name} can't reach you. remove a wall.`;
        return;
      }
      const path = [];
      for (let c = END; c !== -1; c = from.get(c)) path.unshift(c);
      for (const c of path) {
        cells[c].classList.add('p');
        if (c !== START && c !== END) cells[c].textContent = '*';
        await sleep(PF.pathMs);
        if (id !== run) return;
      }
      const steps = path.length - 1;
      best = Math.max(best, steps);
      stat.textContent = `explored ${order.length} · path ${steps} · best ${best}`;
    }

    grid.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const c = +b.dataset.i;
      if (c === START || c === END) return;
      wall.has(c) ? wall.delete(c) : wall.add(c);
      solve();
    });
    solve();
  }

  // ---------- whoami, neofetch and links: built from config.js, the same in both panes ----------
  function photoCanvas() {
    const pic = el('canvas', {className: 'pic', width: PX, height: PX});
    pic.setAttribute('role', 'img');
    pic.setAttribute('aria-label', SITE.photoAlt);
    return pic;
  }

  function whoami(t) {
    const h = el('h2', {textContent: SITE.name});
    if (SITE.superscript) h.append(el('sup', {textContent: SITE.superscript}));
    const box = el('div', {}, el('div', {className: 'who'}, photoCanvas(), h), el('p', {className: 'bio', textContent: SITE.bio}));
    if (SITE.note) box.append(el('p', {className: 'dim', textContent: SITE.note}));
    t.add(box);
    paintPics();
  }

  const SWATCHES = ['--bg', '--dark', '--dim', '--g', '--hi'];   // the theme, like neofetch's colour blocks
  function neofetch(t) {
    const user = SITE.prompt.split(':')[0];                         // lewis@lll
    const info = el('div', {className: 'fetch-info'},
      el('p', {className: 'user', textContent: user}),
      el('p', {className: 'dim', textContent: '-'.repeat(user.length)}),
      ...SITE.fetch.map(([key, value]) =>
        el('p', {}, el('span', {className: 'k', textContent: `${key}: `}), typeof value === 'function' ? value() : value)),
      el('div', {className: 'swatches'}, ...SWATCHES.map(v => { const i = el('i'); i.style.background = `var(${v})`; return i; })));
    t.add(el('div', {className: 'fetch'}, photoCanvas(), info));
    paintPics();
  }
  const links = t => t.add(el('ul', {className: 'links'}, ...SITE.links.map(l =>
    el('li', {}, el('a', {href: l.href, textContent: l.name}), el('span', {textContent: l.show})))));

  // ---------- commands: (args, terminal, job) ----------
  const HELP = [
    ['python3 lewis.py [n]', `print ${CUBE.word} n³ times (n up to ${CUBE.maxN})`],
    ['cat lewis.py', 'show the code'],
    ['optimise', 'make it O(1)'],
    ['pathfind', 'build walls, watch BFS find a way'],
    ['neofetch', 'system info, sort of'],
    ['whoami', 'about me'],
    ['ls ~/links', SITE.links.map(l => l.name).join(', ')],
    ['clear', 'clear the screen']
  ];
  const say = s => (a, t) => t.text(s);
  const C = {
    help: (a, t) => { t.html(HELP.map(([c, d]) => `<span>${esc(c)}</span><span class="dim">${esc(d)}</span>`).join('')).className = 'help'; },
    whoami: (a, t) => whoami(t),
    neofetch: (a, t) => neofetch(t),
    ls: (a, t) => {
      const dir = (a[0] || '').replace(/^~\/?/, '').replace(/\/$/, '');
      if (dir === 'links') return links(t);
      if (!dir) return t.html('lewis.py  pathfind  <span class="kw">links/</span>', 'p');
      t.text(`ls: ${a[0]}: no such file or directory`);
    },
    cat: (a, t) => a[0] === 'lewis.py' ? listing(t, CODE) : t.text(a[0] ? `cat: ${a[0]}: no such file` : 'cat: give it a file. try lewis.py'),
    python3: async (a, t, job) => {
      if (a[0] !== 'lewis.py') return t.text(a[0] ? `python3: can't open file '${a[0]}'` : 'no repl here, sorry. try: python3 lewis.py');
      await runCube(t, parseInt(a[1], 10), job);
    },
    optimise: (a, t) => {
      listing(t, ['# lewis.py, optimised', `print("${CUBE.word}")  # O(1)`]);
      t.add(el('p', {className: 'one', textContent: CUBE.word}));
      t.text(`1 ${CUBE.word} printed in 0.00s. only one, though.`);
    },
    pathfind: (a, t) => pathfind(t),
    clear: (a, t) => { t.log.replaceChildren(); },
    echo: (a, t) => t.text(a.join(' ')),
    date: (a, t) => t.text(new Date().toString()),
    sudo: say(`${SITE.name} is not in the sudoers file. this incident will be reported.`),
    rm: say(`rm: permission denied. the other two ${SITE.name}es are staying.`),
    exit: say('logout? there are three of us. someone has to stay.'),
    pwd: say(`/home/${SITE.name}/${SITE.name}/${SITE.name}`)
  };
  Object.assign(C, {
    optimize: C.optimise,
    './pathfind': C.pathfind,
    python: C.python3,
    lewis: (a, t, job) => C.python3(['lewis.py', ...a], t, job),
    contact: (a, t) => links(t)
  });
  const parse = line => { const [name, ...args] = line.trim().split(/\s+/); return {name, args}; };

  // ---------- left pane: runs its commands, then the process ends ----------
  const left = makeTerm($('left'));
  (async () => {
    for (const line of SITE.leftPane) {
      const {name, args} = parse(line);
      left.echo(line);
      await C[name](args, left, {live: () => true});
      await sleep(T.leftStepMs);
    }
    left.text('[process completed]', 'done');
  })();

  // ---------- right pane: yours to play with ----------
  const right = makeTerm($('right'));
  const input = $('cmd'), stopBtn = $('stop'), chips = $('chips');
  $('ps').textContent = SITE.prompt;
  let current = 0, busy = false;   // current: id of the running job; bumping it cancels that job
  const newJob = () => { const id = ++current; return {live: () => id === current}; };
  const history = [];
  let histAt = 0;

  for (const b of SITE.buttons) chips.insertBefore(el('button', {textContent: b.label, onclick: () => typeAndRun(b.cmd)}), stopBtn);
  const runButtons = [...chips.querySelectorAll('button:not(#stop)')];

  function setBusy(b) {
    busy = b;
    input.disabled = b;
    runButtons.forEach(x => x.disabled = b);
    stopBtn.hidden = !b;   // ctrl+c only shows while something is running
    if (!b && finePointer) input.focus({preventScroll: true});
    right.down();
  }

  async function run(raw) {
    const line = raw.trim();
    right.echo(line);
    if (!line) return;
    history.push(line);
    histAt = history.length;
    const {name, args} = parse(line);
    const fn = C[name];
    if (!fn) return void right.text(`${name}: command not found. try help`);
    const job = newJob();
    setBusy(true);
    try { await fn(args, right, job); } finally { if (job.live()) setBusy(false); }
  }

  async function typeAndRun(line) {
    if (busy) return;
    for (let i = 1; i <= line.length && !reduceMotion; i++) { input.value = line.slice(0, i); await sleep(T.typeCharMs); }
    input.value = '';
    await run(line);
  }

  function stop() {
    if (!busy) return;
    newJob();   // invalidates the running one
    right.text('^C');
    setBusy(false);
  }

  input.form.addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; run(v); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' && histAt > 0) { e.preventDefault(); input.value = history[--histAt]; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); histAt = Math.min(history.length, histAt + 1); input.value = history[histAt] || ''; }
    else if (e.key === 'Tab' && input.value) {
      const match = Object.keys(C).filter(k => k.startsWith(input.value));
      if (match.length === 1) { e.preventDefault(); input.value = match[0] + ' '; }
    }
  });
  addEventListener('keydown', e => {
    if (e.ctrlKey && e.key.toLowerCase() === 'c' && busy && !getSelection().toString()) { e.preventDefault(); stop(); }
  });
  stopBtn.addEventListener('click', stop);
  right.scr.addEventListener('click', e => {
    if (finePointer && !e.target.closest('button,a') && !getSelection().toString()) input.focus({preventScroll: true});
  });

  (async () => {
    const job = newJob();
    setBusy(true);
    for (const [i, line] of SITE.rightPane.entries()) {
      if (i) await sleep(T.bootPauseMs);
      if (!job.live()) return;
      const {name, args} = parse(line);
      right.echo(line);
      await C[name](args, right, job);
    }
    if (!job.live()) return;
    right.text('type help, or tap a command below.', 'dim');
    setBusy(false);
  })();

  // ---------- status bar ----------
  $('bar0').textContent = SITE.statusBar[0];
  $('bar1').textContent = SITE.statusBar[1];
  const pad = n => String(n).padStart(2, '0');
  const tick = () => { const d = new Date(); $('clock').textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  tick();
  setInterval(tick, T.clockMs);
}
