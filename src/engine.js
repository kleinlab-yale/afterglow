export const SIZE = 7;
const CELL_COUNT = SIZE * SIZE;
const CAMPAIGN_LENGTH = 365;

export const TILES = [
  { id: 'rose', name: 'Lantern', plural: 'Lanterns' },
  { id: 'violet', name: 'Silk spool', plural: 'Silk spools' },
  { id: 'mint', name: 'Jade bi disc', plural: 'Jade bi discs' },
  { id: 'gold', name: 'Brass coin', plural: 'Brass coins' },
  { id: 'blue', name: 'Teacup', plural: 'Teacups' },
  { id: 'orange', name: 'Yuanbao ingot', plural: 'Yuanbao ingots' },
];

// These groups set puzzle difficulty and opening layouts independently of the story chapters.
const puzzleGroups = [
  {
    start: 1,
    names: ['Lantern Lane', 'Morning Market', 'Blue Courtyard', 'Golden Hour', 'Courtyard Windows',
      'Bicycle Alley', 'The Fabric Stall', 'A Cup of Tea', 'Corner Tailor', 'Paper Lanterns'],
  },
  {
    start: 16,
    names: ['Market Day', 'Secondhand Row', 'Button Stall', 'Covered Market', 'Beaded Trims',
      'Old Books and Brocade', 'Sunday Bargains', 'The Shoe Repair', 'Market Closing', 'Silk and Canvas'],
  },
  {
    start: 50,
    names: ['First Fitting', 'Cutting Table', 'A Bolt of Silk', 'The Workroom', 'Basting Stitches',
      'Paper Patterns', 'The Fitting Room', 'Sample Sale', 'Evening Shift', 'A Final Stitch'],
  },
  {
    start: 100,
    names: ['Backstage in Beijing', 'Dress Rehearsal', 'Flashbulbs', 'The Waiting Room', 'Front Row',
      'An Evening Premiere', 'Runway Lights', 'Last Looks', 'Final Walk', 'City After Dark'],
  },
  {
    start: 170,
    names: ['Arrival in New York', 'Fifth Avenue', 'Hudson at Night', 'Skyline Lights', 'West Village',
      'Gallery Opening', 'Garment District', 'Park Avenue', 'Rooftop Fitting', 'Downtown After Hours'],
  },
  {
    start: 310,
    names: ['Coastal Drive', 'The Sound', 'Greenwich Avenue', 'Harbor Lights', 'Garden Terrace',
      'Open House', 'Stone Steps', 'Sunset on the Sound', 'Gold Coast Evening', 'The Estate Gardens'],
  },
];

const milestoneTitles = {
  25: 'Farewell to the Lanes',
  26: 'Across Beijing',
  165: 'The Studio Fitting',
  169: 'Last Night in Beijing',
};

const patchPatterns = [
  (row, column) => Math.abs(row - 3) <= 1 && Math.abs(column - 3) <= 2,
  (row, column) => row === 3 || column === 3,
  (row, column) => Math.max(Math.abs(row - 3), Math.abs(column - 3)) === 2,
  (row, column) => row === column || row + column === SIZE - 1,
  (row, column) => ((row === 1 || row === 5) && column !== 3)
    || ((column === 1 || column === 5) && row !== 3),
  (row, column) => Math.abs(row - 3) + Math.abs(column - 3) <= 3,
  (row, column) => ((row === 0 || row === 6) && (column < 2 || column > 4))
    || ((column === 0 || column === 6) && (row < 2 || row > 4)),
  (row, column) => (row + column) % 2 === 0 && (row + column > 2 && row + column < 10),
  (row, column) => Math.abs(row - 3) === 1 || Math.abs(column - 3) === 1,
];

const roundTypes = [
  { colors: 2, patches: false, moves: 28 },
  { colors: 1, patches: true, moves: 31 },
  { colors: 3, patches: false, moves: 31 },
  { colors: 0, patches: true, moves: 31 },
  { colors: 2, patches: true, moves: 33 },
  { colors: 3, patches: true, moves: 36 },
  { colors: 2, patches: false, moves: 29 },
];

const boardShapes = [
  ['Fan', ['...#...', '..###..', '.#####.', '#######', '#######', '#######', '.#####.']],
  ['Lantern', ['..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..']],
  ['Arch', ['..###..', '.#####.', '#######', '#######', '###.###', '###.###', '###.###']],
  ['Ribbon', ['#####..', '######.', '#######', '#######', '#######', '.######', '..#####']],
];

const allSlots = Array.from({ length: CELL_COUNT }, (_, index) => index);

function campaignLevel(id, shaped = true) {
  if (id === 1 || id === CAMPAIGN_LENGTH) {
    const first = id === 1;
    return {
      id, title: first ? 'Lantern Lane' : 'The Housewarming', moves: first ? 27 : 39,
      goals: first ? { frost: CELL_COUNT } : { rose: 22, violet: 22, frost: CELL_COUNT },
      surface: first ? 'fabric' : 'frost',
      frost: [...allSlots],
      holes: [],
    };
  }

  const chapter = puzzleGroups.findLastIndex(({ start }) => start <= id);
  const { start, names } = puzzleGroups[chapter];
  const chapterLevel = id - start;
  const { colors, patches, moves } = roundTypes[(id - 2) % roundTypes.length];
  const pattern = patchPatterns[Math.floor(id / 3) % patchPatterns.length];
  const irregular = shaped && id >= 4 && (id % 4 === 0 || id % 11 === 6);
  const [shape, rows] = irregular ? boardShapes[(Math.floor((id - 4) / 4) + chapter) % boardShapes.length] : [];
  const holes = rows ? allSlots.filter(index => rows[rowOf(index)][columnOf(index)] === '.') : [];
  const frost = patches ? allSlots.filter(index => !holes.includes(index) && pattern(rowOf(index), columnOf(index))) : [];
  const colorStart = (id + Math.floor(id / TILES.length)) % TILES.length;
  const goals = Object.fromEntries(Array.from({ length: colors }, (_, index) => {
    const tile = TILES[(colorStart + index * 2) % TILES.length];
    return [tile.id, 13 + chapter * 2 + (id + index * 7) % 6];
  }));
  if (frost.length) goals.frost = frost.length;

  return {
    id,
    title: milestoneTitles[id] ?? names[chapterLevel % names.length],
    moves: moves + Math.floor(chapter / 2),
    goals,
    frost,
    holes,
    shape,
    surface: frost.length ? (chapter < 2 ? 'fabric' : 'frost') : null,
  };
}

// These rounds use alternate seeds to keep tight starting layouts out of the campaign.
const alternateOpenings = [
  [16, 22, 28, 41, 45, 50, 67, 73, 90, 93, 100, 110, 111, 120, 125, 129, 133, 139, 142, 146, 148,
    156, 158, 163, 167, 171, 174, 190, 191, 199, 208, 223, 224, 239, 240, 247, 252, 261, 265, 272, 275,
    278, 280, 282, 286, 295, 298, 311, 314, 315, 322, 326, 330, 333, 337, 338, 342, 352, 356, 361, 362],
  [101, 141, 155, 179, 200, 204, 213, 235, 237, 238, 241, 242, 251, 303, 308, 309, 312, 331, 335, 358, 360],
  [130, 243, 254, 296, 306, 317, 319],
  [183, 291, 310, 345, 351],
  [214],
  [323, 340],
  [123],
];

const shapedOpenings = [
  [12, 17, 24, 32, 68, 76, 112, 136, 168, 180, 216, 268, 300],
  [39, 40, 156, 171, 314, 336, 356],
  [270, 284, 316],
  [16, 144, 200, 358],
  [188, 260, 344, 347],
  [352],
  [],
  [303],
  [],
  [],
  [172],
];

export const LEVELS = Array.from({ length: CAMPAIGN_LENGTH }, (_, index) => campaignLevel(index + 1));

export function levelForSavedBoard(id, board) {
  const level = LEVELS[id - 1];
  if (level.holes.length && board.every(cell => cell !== null)) return campaignLevel(id, false);
  return level;
}

function nextRandom(rng) {
  rng ^= rng << 13;
  rng ^= rng >>> 17;
  rng ^= rng << 5;
  return rng >>> 0;
}

function typeFrom(rng) {
  return TILES[rng % TILES.length].id;
}

function columnOf(index) {
  return index % SIZE;
}

function rowOf(index) {
  return Math.floor(index / SIZE);
}

function adjacent(from, to) {
  return Number.isInteger(from) && Number.isInteger(to)
    && from >= 0 && from < CELL_COUNT && to >= 0 && to < CELL_COUNT
    && Math.abs(rowOf(from) - rowOf(to)) + Math.abs(columnOf(from) - columnOf(to)) === 1;
}

function placeAt(cell, slot) {
  return { type: cell.type, power: cell.power, frost: slot.frost };
}

function swap(board, from, to) {
  const swapped = [...board];
  swapped[from] = placeAt(board[to], board[from]);
  swapped[to] = placeAt(board[from], board[to]);
  return swapped;
}

function matchingType(cell) {
  return cell?.power === 'prism' || cell?.power === 'firecracker' ? null : cell?.type;
}

function matches(board) {
  const groups = [];

  function addRun(type, cells, direction) {
    const overlapping = groups.filter(group => cells.some(cell => group.cells.has(cell)));
    const group = { type, cells: new Set(cells), runs: [{ cells, direction }] };
    for (const previous of overlapping) {
      for (const cell of previous.cells) group.cells.add(cell);
      group.runs.push(...previous.runs);
      groups.splice(groups.indexOf(previous), 1);
    }
    groups.push(group);
  }

  for (const direction of ['row', 'column']) {
    for (let lane = 0; lane < SIZE; lane++) {
      const first = direction === 'row' ? lane * SIZE : lane;
      const stride = direction === 'row' ? 1 : SIZE;
      for (let start = 0; start < SIZE;) {
        const type = matchingType(board[first + start * stride]);
        let end = start + 1;
        while (type && end < SIZE && matchingType(board[first + end * stride]) === type) end++;

        if (type && end - start >= 3) {
          const cells = Array.from({ length: end - start }, (_, offset) => first + (start + offset) * stride);
          addRun(type, cells, direction);
        }
        start = end;
      }
    }
  }

  if (board.includes(null)) {
    for (let row = 0; row < SIZE - 1; row++) {
      for (let column = 0; column < SIZE - 1; column++) {
        const index = row * SIZE + column;
        const type = matchingType(board[index]);
        const cells = [index, index + 1, index + SIZE, index + SIZE + 1];
        if (type && cells.every(cell => matchingType(board[cell]) === type)) addRun(type, cells, 'square');
      }
    }
  }

  return groups;
}

function powerFor(group) {
  const lines = group.runs.filter(run => run.direction !== 'square');
  if (lines.some(run => run.cells.length >= 5)) return 'prism';
  if (lines.some(run => run.direction === 'row') && lines.some(run => run.direction === 'column')) return 'burst';
  const beam = lines.find(run => run.cells.length === 4);
  if (beam) return beam.direction;
  return group.runs.some(run => run.direction === 'square') ? 'firecracker' : null;
}

function powerAnchor(board, group, preferred) {
  const intersections = [...group.cells].filter((cell) =>
    group.runs.filter((run) => run.cells.includes(cell)).length > 1);
  const [run] = group.runs;
  const choices = [...preferred, ...intersections, run.cells[Math.floor(run.cells.length / 2)], ...group.cells];
  return choices.find((cell) => group.cells.has(cell) && !board[cell].power);
}

function mostCommonType(board) {
  const counts = {};
  for (const cell of board) if (cell) counts[cell.type] = (counts[cell.type] ?? 0) + 1;
  return TILES.reduce((best, { id }) => (counts[id] ?? 0) > (counts[best] ?? 0) ? id : best, TILES[0].id);
}

function blastCells(board, index, { type } = {}) {
  const row = rowOf(index);
  const column = columnOf(index);
  const indexes = board.keys();

  switch (board[index].power) {
    case 'row':
      return Array.from({ length: SIZE }, (_, offset) => row * SIZE + offset);
    case 'column':
      return Array.from({ length: SIZE }, (_, offset) => offset * SIZE + column);
    case 'burst':
      return [...indexes].filter((cell) => Math.abs(rowOf(cell) - row) <= 1 && Math.abs(columnOf(cell) - column) <= 1);
    case 'firecracker':
      return [...indexes].filter((cell) => Math.abs(rowOf(cell) - row) + Math.abs(columnOf(cell) - column) <= 1);
    case 'prism': {
      const target = type ?? mostCommonType(board);
      return [...indexes].filter((cell) => target === '*' || board[cell]?.type === target);
    }
    default:
      return [];
  }
}

function hitsFor(board, groups, preferred, activations) {
  const hit = new Set(activations.keys());
  const created = new Map();

  for (const group of groups) {
    for (const cell of group.cells) hit.add(cell);
    const power = powerFor(group);
    if (!power) continue;

    const anchor = powerAnchor(board, group, preferred);
    if (anchor !== undefined) created.set(anchor, power);
  }

  const triggered = [];
  const blasts = [];
  // Set iteration includes cells added by a blast, so each power chains at most once.
  for (const cell of hit) {
    if (!board[cell].power) continue;
    triggered.push({ index: cell, power: board[cell].power });
    const targets = blastCells(board, cell, activations.get(cell)).filter(index => board[index]);
    blasts.push({ source: cell, targets });
    for (const affected of targets) hit.add(affected);
  }

  return { hit, created, triggered, blasts };
}

function powerActivations(board, from, to) {
  const activations = new Map();
  for (const [index, other] of [[from, to], [to, from]]) {
    if (!board[index].power) continue;
    activations.set(index, { type: board[other].power === 'prism' ? '*' : board[other].type });
  }
  return activations;
}

function markPressure(board, remaining) {
  if (!remaining.frost || remaining.frost > 16) return [];
  const markers = board.flatMap((cell, index) => cell?.frost ? [index] : []);
  return board.map((_, index) => {
    const row = rowOf(index);
    const column = columnOf(index);
    let best = 0;
    for (const marker of markers) {
      const down = row - rowOf(marker);
      const across = Math.abs(column - columnOf(marker));
      // Clearing below a marker changes the gem on the marker, even several rows away.
      const directlyBelow = down > 0 && across === 0 ? 2.6 : 0;
      const nearby = Math.max(0, 2.1 - (Math.abs(down) + across) * .53);
      best = Math.max(best, directlyBelow, nearby);
    }
    return best;
  });
}

export function findHint(board, remaining = {}) {
  const hint = findHintPreview(board, remaining);
  return hint ? [hint.from, hint.to] : null;
}

export function findHintPreview(board, remaining = {}) {
  let best = null;
  let bestValue = -Infinity;
  const pressure = markPressure(board, remaining);

  for (let from = 0; from < CELL_COUNT; from++) {
    if (!board[from]) continue;
    const neighbors = [];
    if (columnOf(from) < SIZE - 1) neighbors.push(from + 1);
    if (rowOf(from) < SIZE - 1) neighbors.push(from + SIZE);

    for (const to of neighbors) {
      if (!board[to]) continue;
      if (!board[from].power && !board[to].power && board[from].type === board[to].type) continue;
      const swapped = swap(board, from, to);
      const groups = matches(swapped);
      const activations = powerActivations(swapped, from, to);
      if (!groups.length && !activations.size) continue;

      const { hit, created, triggered, blasts } = hitsFor(swapped, groups, [to, from], activations);
      const collect = { ...remaining };
      let value = hit.size + created.size * 5;
      for (const index of hit) {
        const { type, frost } = swapped[index];
        if (!created.has(index) && collect[type] > 0) {
          value += 7;
          collect[type]--;
        }
        if (frost && collect.frost > 0) {
          value += remaining.frost <= 5 ? 19 : 11;
          collect.frost--;
        } else if (!created.has(index)) {
          value += pressure[index] ?? 0;
        }
      }
      if (value > bestValue) {
        best = { from, to, groups, hit, triggered, blasts };
        bestValue = value;
      }
    }
  }

  if (!best) return null;

  let { from, to } = best;
  const directPower = board[from].power || board[to].power;
  const runs = best.groups.flatMap(group => group.runs);
  const endsInMatch = runs.some(run => run.cells.includes(to));
  // Point from the power piece or from the piece that moves into the match.
  if (directPower ? !board[from].power : !endsInMatch) [from, to] = [to, from];
  const destinationRuns = runs.filter(run => run.cells.includes(to));
  const match = directPower ? null : destinationRuns.find(run => run.direction !== 'square') ?? destinationRuns[0];

  return {
    from, to, match, triggered: best.triggered, blasts: best.blasts,
    patches: [...best.hit].filter(index => board[index].frost),
  };
}

function containsMove(board) {
  for (let from = 0; from < CELL_COUNT; from++) {
    if (!board[from]) continue;
    if (board[from].power) return true;
    for (const to of [from + 1, from + SIZE]) {
      if (!adjacent(from, to) || !board[to] || board[from].type === board[to].type) continue;
      if (matches(swap(board, from, to)).length) return true;
    }
  }
  return false;
}

function startingBoard(frost, seed, holes = new Set()) {
  let rng = seed;
  while (true) {
    const board = [];
    for (let index = 0; index < CELL_COUNT; index++) {
      if (holes.has(index)) {
        board.push(null);
        continue;
      }
      const row = rowOf(index);
      const column = columnOf(index);
      let type;
      do {
        rng = nextRandom(rng);
        type = typeFrom(rng);
      } while (
        (column > 1 && board[index - 1]?.type === type && board[index - 2]?.type === type)
        || (row > 1 && board[index - SIZE]?.type === type && board[index - SIZE * 2]?.type === type)
        || (holes.size && row > 0 && column > 0 && board[index - 1]?.type === type
          && board[index - SIZE]?.type === type && board[index - SIZE - 1]?.type === type)
      );
      board.push({ type, frost: frost.has(index) });
    }
    if (containsMove(board)) return { board, rng };
  }
}

export function createGame(levelId = 1, seed) {
  const level = LEVELS.find(({ id }) => id === levelId) ?? LEVELS[0];
  const shapedSeed = level.shape ? shapedOpenings.findIndex(ids => ids.includes(level.id)) + 1 : 0;
  const alternate = shapedSeed || alternateOpenings.findIndex(ids => ids.includes(level.id)) + 1;
  const defaultSeed = level.id === 1 ? 137 : (Math.imul(level.id + CAMPAIGN_LENGTH * alternate, 0x9e3779b9) >>> 0);
  const { board, rng } = startingBoard(new Set(level.frost), (seed >>> 0) || defaultSeed, new Set(level.holes));
  if (level.id === 4) board[3 * SIZE + 3].power = 'firecracker';
  return { level, board, rng, moves: level.moves, remaining: { ...level.goals }, score: 0, status: 'playing' };
}

function fallAndFill(board, hit, created, seed) {
  let rng = seed;
  const nextBoard = Array(CELL_COUNT).fill(null);
  const falls = [];

  for (let column = 0; column < SIZE; column++) {
    const lane = Array.from({ length: SIZE }, (_, row) => row * SIZE + column)
      .filter(index => board[index]);
    let targetRow = lane.length - 1;
    for (let row = targetRow; row >= 0; row--) {
      const from = lane[row];
      if (hit.has(from) && !created.has(from)) continue;

      const to = lane[targetRow];
      const power = created.get(from) ?? board[from].power;
      nextBoard[to] = { type: board[from].type, power, frost: board[to].frost && !hit.has(to) };
      if (from !== to) falls.push({ from, to, distance: rowOf(to) - rowOf(from) });
      targetRow--;
    }

    const distance = targetRow + 1;
    for (let row = targetRow; row >= 0; row--) {
      const to = lane[row];
      rng = nextRandom(rng);
      nextBoard[to] = { type: typeFrom(rng), frost: board[to].frost && !hit.has(to) };
      falls.push({ from: null, to, distance });
    }
  }

  return { board: nextBoard, rng, falls };
}

function shuffledBoard(board, seed) {
  let rng = seed;
  const slots = allSlots.filter(index => board[index]);
  for (let attempt = 0; attempt < 12; attempt++) {
    const shuffled = slots.map(index => board[index]);
    for (let index = shuffled.length - 1; index > 0; index--) {
      rng = nextRandom(rng);
      const other = rng % (index + 1);
      [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
    }

    const candidate = Array(CELL_COUNT).fill(null);
    slots.forEach((index, offset) => { candidate[index] = placeAt(shuffled[offset], board[index]); });
    if (!matches(candidate).length && containsMove(candidate)) return { board: candidate, rng };
  }

  const frost = new Set(slots.filter(index => board[index].frost));
  const holes = new Set(allSlots.filter(index => !board[index]));
  return startingBoard(frost, rng, holes);
}

export function playSwap(game, from, to) {
  const invalid = { valid: false, game, steps: [], swappedBoard: null };
  if (game.status !== 'playing' || !adjacent(from, to) || !game.board[from] || !game.board[to]) return invalid;

  const swappedBoard = swap(game.board, from, to);
  const groups = matches(swappedBoard);
  const activations = powerActivations(swappedBoard, from, to);
  if (!groups.length && !activations.size) return { ...invalid, swappedBoard };

  const result = resolveBoard(game, swappedBoard, game.moves - 1, {
    groups, activations, preferred: [to, from],
  });
  return { ...result, valid: true, swappedBoard };
}

export function useSupernova(game) {
  if (game.status !== 'playing') return { valid: false, game, steps: [], swappedBoard: null };
  const result = resolveBoard(game, game.board, game.moves, { supernova: true });
  return { ...result, valid: true, swappedBoard: null };
}

function resolveBoard(game, board, moves, { groups = [], activations = new Map(), preferred = [], supernova = false }) {
  const remaining = { ...game.remaining };
  const steps = [];
  let score = game.score;
  let rng = game.rng;

  for (let cascade = 1; supernova || groups.length || activations.size; cascade++) {
    const { hit, created, triggered, blasts } = supernova
      ? { hit: new Set(allSlots.filter(index => board[index])), created: new Map(), triggered: [], blasts: [] }
      : hitsFor(board, groups, cascade === 1 ? preferred : [], activations);
    const cleared = [...hit].filter((cell) => !created.has(cell));
    const frostCleared = [...hit].filter((cell) => board[cell].frost);

    for (const index of cleared) {
      const { type } = board[index];
      if (remaining[type] > 0) remaining[type]--;
    }
    if (remaining.frost > 0) remaining.frost = Math.max(0, remaining.frost - frostCleared.length);

    const points = cleared.length * 60 * Math.min(cascade, 5) + created.size * 120 + frostCleared.length * 90;
    score += points;
    const next = fallAndFill(board, hit, created, rng);
    board = next.board;
    rng = next.rng;
    steps.push({
      cleared, frostCleared, triggered, blasts, points, cascade,
      created: [...created].map(([index, power]) => ({ index, power })),
      board, falls: next.falls, score, remaining: { ...remaining },
      ...(supernova ? { supernova: true } : {}),
    });
    supernova = false;
    groups = matches(board);
    activations = new Map();
  }

  const status = Object.values(remaining).every((value) => value === 0) ? 'won' : moves === 0 ? 'lost' : 'playing';
  if (status === 'playing' && !containsMove(board)) {
    const next = shuffledBoard(board, rng);
    board = next.board;
    rng = next.rng;
    steps.push({ cleared: [], created: [], frostCleared: [], triggered: [], board, falls: [], score, points: 0, remaining: { ...remaining }, shuffled: true });
  }

  return { game: { ...game, board, moves, remaining, score, rng, status }, steps };
}
