// Everything you'd want to change about the site lives in this file.
// terminal.js reads it; you shouldn't need to touch that file to customise anything.

window.SITE = {
  // ---- who you are (printed by `whoami`, `neofetch` and `ls ~/links`) ----
  name: 'lewis',
  superscript: '3',           // the little ³ after the name; '' to hide
  bio: 'Second-year Computer Science student at UOY. C, Java, Python, OS, FPGA',
  note: '# looking for a placement. Contact me',   // dim line under the bio; '' to hide
  photo: 'photo.jpg',          // put a square-ish photo next to index.html; a drawn placeholder shows if it's missing
  photoAlt: 'Photo of Lewis',
  photoPixels: 96,             // dither resolution: lower is chunkier

  links: [
    {name: 'email',    href: 'mailto:lewis@lewislewislewis.com',          show: 'lewis@lewislewislewis.com'},
    {name: 'github',   href: 'https://github.com/GJammy',                 show: 'github.com/GJammy'},
    {name: 'linkedin', href: 'https://www.linkedin.com/in/lewisjandrews/', show: 'linkedin.com/in/lewisjandrews'}
  ],

  // ---- neofetch: the system-info card the left pane opens with ----
  // value can be text, or a function that works it out when the card is drawn
  fetch: [
    ['OS',         'lewisOS³'],
    ['Host',       'lewislewislewis.com'],
    ['Uni',        'University of York'],
    ['Course',     'Computer Science, 2nd year'],
    ['Languages',  'C, Java, Python'],
    ['Interests',  'operating systems, FPGAs'],
    ['Shell',      'bash'],
    ['Resolution', () => `${screen.width || innerWidth}x${screen.height || innerHeight}`],
    ['Status',     'looking for a placement'],
  ],

  // ---- the terminals ----
  prompt: 'lewis@lll:~$',
  leftPane: ['neofetch', 'ls ~/links'],         // what the read-only left pane runs on load
  rightPane: ['cat lewis.py', 'python3 lewis.py'], // what the interactive right pane runs on load
  buttons: [                                   // tap-to-run buttons under the right pane
    {label: 'lewis.py', cmd: 'python3 lewis.py'},
    {label: 'help',     cmd: 'help'},
    {label: 'clear',    cmd: 'clear'}
  ],
  statusBar: ['[lll] lewis³', '0:neofetch 1:bash*'],  // left and middle of the bottom bar; the clock goes on the right

  // ---- python3 lewis.py [n] ----
  cube: {
    word: 'lewis',       // what gets printed n³ times
    defaultN: 3,
    maxN: 10,
    warnAt: 7,           // from this n, print a "this could take a while" warning first
    fullWordUpTo: 4,     // print the whole word up to this n...
    letterUpTo: 6,       // ...then just its first letter up to this n, then a block
    printBudgetMs: 160   // ms per print is this / n, so total time grows like n²
  },

  // ---- pathfind ----
  pathfind: {
    size: 9,             // grid is size × size
    walls: 18,           // random walls on a new board (always leaves a path)
    exploreMs: 7,        // delay per explored cell in the animation
    pathMs: 22           // delay per cell when drawing the found path
  },

  // ---- pacing ----
  timing: {
    typeCharMs: 28,      // typing speed when a button types a command
    leftStepMs: 120,     // gap between the left pane's commands
    bootPauseMs: 500,    // pause between the right pane's start-up commands
    warnPauseMs: 700,    // how long the big-n warning shows before it runs
    frameMs: 16,         // prints are batched to about one screen frame
    clockMs: 15000       // how often the status-bar clock updates
  }
};
