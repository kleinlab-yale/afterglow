import { deepEqual, equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import { createGame, findHint, findHintPreview, levelForSavedBoard, LEVELS, playSwap, SIZE, TILES, useFirecracker, useSupernova } from './engine.js?v=5';

function fixture(level = 1) {
  const game = createGame(level);
  game.remaining = { rose: 100, frost: 2 };
  game.board = game.board.map((cell, index) => cell && ({
    type: TILES[(Math.floor(index / SIZE) + (index % SIZE) * 2) % TILES.length].id,
    frost: false,
  }));
  return game;
}

test('all 365 rounds have a reproducible opening and a winning hint path', () => {
  equal(LEVELS.length, 365);
  for (const { id, title } of LEVELS) {
    let game = createGame(id);
    deepEqual(game, createGame(id));
    if (id === 1) {
      equal(game.level.surface, 'fabric');
      deepEqual(game.remaining, { frost: 9 });
      deepEqual(game.level.frost, [16, 17, 18, 23, 24, 25, 30, 31, 32]);
    }
    while (game.status === 'playing') {
      const hint = findHint(game.board, game.remaining);
      ok(hint, `${title} has a suggested move`);
      const move = playSwap(game, ...hint);
      equal(move.valid, true);
      equal(move.game.moves, game.moves - 1);
      ok(move.game.score > game.score);
      equal(move.game.board.filter(cell => cell?.frost).length, move.game.remaining.frost ?? 0);
      for (const index of game.level.holes) equal(move.game.board[index], null);
      if (move.game.remaining.frost) ok(move.game.status !== 'won');
      game = move.game;
    }
    equal(game.status, 'won', title);
    if (id > 10) ok(game.level.moves - game.moves >= 8, `Level ${id} has a substantial path`);
    const minimumSpareMoves = id <= 10 ? 12 : id < 26 ? 4 : 2;
    ok(game.moves >= minimumSpareMoves, `Level ${id} allows mistakes`);
    if (id >= 26) {
      ok(game.moves <= 7, `Level ${id} has a tighter margin`);
      ok(game.level.moves <= game.level.previousMoves - 2, `Level ${id} has fewer moves`);
    }
  }
});

test('one Large Firecracker helps on the Modern Beijing patch rounds without clearing the opening', () => {
  for (const id of [26, 33, 40]) {
    const game = createGame(id);
    ok(game.remaining.frost > 0);
    const color = Object.keys(game.remaining).find(key => key !== 'frost');
    ok(game.remaining[color] > 9, `Level ${id} includes a collection goal`);
    const placements = game.board.flatMap((cell, index) => cell ? [useFirecracker(game, index)] : []);
    ok(placements.some(({ game: next }) => next.remaining.frost < game.remaining.frost
      && next.remaining[color] < game.remaining[color]), `A well-placed blast helps both goals on Level ${id}`);
    ok(placements.every(({ game: next }) => next.status === 'playing' && next.moves === game.moves));
  }
});

test('Supernova clears all 49 marked squares without consuming a move', () => {
  const game = createGame();
  const level = levelForSavedBoard(1, game.board);
  const opening = { ...game, level, moves: level.moves, remaining: level.goals,
    board: game.board.map(cell => ({ ...cell, frost: true })) };
  const result = useSupernova(opening);
  equal(result.valid, true);
  equal(result.swappedBoard, null);
  equal(result.game.status, 'won');
  equal(result.game.moves, opening.moves);
  const [blast, ...cascades] = result.steps;
  equal(blast.supernova, true);
  equal(new Set(blast.cleared).size, SIZE * SIZE);
  deepEqual(blast.frostCleared, blast.cleared);
  equal(blast.remaining.frost, 0);
  equal(blast.board.length, SIZE * SIZE);
  ok(blast.board.every((cell) => cell.type && !cell.frost));
  ok(cascades.every((step) => !step.supernova));
  equal(opening.remaining.frost, SIZE * SIZE);
  equal(useSupernova(result.game).valid, false);
});

test('an inventory firecracker clears a 3×3 area, chains with board powers and saves the move', () => {
  const game = createGame();
  const expected = [16, 17, 18, 23, 24, 25, 30, 31, 32];
  game.board[24].power = 'row';
  const result = useFirecracker(game, 24);
  equal(result.valid, true);
  equal(result.game.status, 'won');
  equal(result.game.moves, game.moves);
  const [blast] = result.steps;
  deepEqual(blast.blasts[0], { source: 24, targets: expected });
  ok(blast.triggered.some(({ index, power }) => index === 24 && power === 'row'));
  ok(expected.every(index => blast.frostCleared.includes(index)));
  equal(useFirecracker(createGame(4), 2).valid, false);
  equal(useFirecracker(result.game, 24).valid, false);
});

test('shaped boards keep their gaps through swaps, falls, and Supernova', () => {
  const game = createGame(4);
  ok(game.level.holes.length > 0);
  equal(game.board[2], null);
  equal(playSwap(game, 3, 2).game, game);
  const result = useSupernova(game);
  equal(result.game.moves, game.moves);
  equal(result.steps[0].cleared.length, game.board.filter(Boolean).length);
  for (const index of game.level.holes) {
    equal(result.game.board[index], null);
    ok(result.steps.every(step => !step.cleared.includes(index)
      && !step.falls.some(fall => fall.from === index || fall.to === index)));
  }
});

test('a 2×2 match creates a firecracker that can set off a beam', () => {
  const game = fixture(4);
  for (const index of [9, 10, 16, 18]) game.board[index].type = 'rose';
  game.board[17].type = 'violet';
  const match = playSwap(game, 18, 17);
  deepEqual(match.steps[0].created, [{ index: 17, power: 'firecracker' }]);
  const firecracker = playSwap(match.game, 17, 18);
  deepEqual(firecracker.steps[0].triggered, [{ index: 18, power: 'firecracker' }]);
  deepEqual(firecracker.steps[0].cleared.toSorted((a, b) => a - b), [11, 17, 18, 19, 25]);
  match.game.board[25].power = 'row';
  const chain = playSwap(match.game, 17, 18);
  deepEqual(chain.steps[0].triggered, [{ index: 18, power: 'firecracker' }, { index: 25, power: 'row' }]);
  deepEqual(chain.steps[0].blasts, [
    { source: 18, targets: [11, 17, 18, 19, 25] },
    { source: 25, targets: [21, 22, 23, 24, 25, 26, 27] },
  ]);
  ok([21, 22, 23, 24, 25, 26, 27].every(index => chain.steps[0].cleared.includes(index)));
});

test('the Blue Courtyard hint points the coin into its match with the bundle', () => {
  const game = createGame(3);
  const colors = { O: 'orange', B: 'blue', R: 'rose', M: 'mint', G: 'gold', V: 'violet' };
  const rows = ['OBORMRR', 'GVGVMGM', 'MOBOVGR', 'GRVVOOG', 'ROGGRMB', 'BMRGVGB', 'OGBMGMO'];
  game.board = [...rows.join('')].map((color, index) => ({
    type: colors[color], power: index === 38 ? 'burst' : undefined, frost: index === 45,
  }));
  game.remaining = { gold: 0, frost: 1 };

  const hint = findHintPreview(game.board, game.remaining);
  deepEqual(hint, {
    from: 46, to: 39, match: { cells: [38, 39, 40], direction: 'row' },
    triggered: [{ index: 38, power: 'burst' }],
    blasts: [{ source: 38, targets: [30, 31, 32, 37, 38, 39, 44, 45, 46] }], patches: [45],
  });
  equal(playSwap(game, hint.from, hint.to).game.status, 'won');
});

test('sliding a column beam into an identical piece previews its destination column', () => {
  const game = fixture();
  const from = 21;
  const to = 22;
  game.board[from].power = 'column';
  game.board[to].type = game.board[from].type;
  game.board[1].frost = true;
  game.remaining = { frost: 1 };

  const hint = findHintPreview(game.board, game.remaining);
  equal(hint.from, from);
  equal(hint.to, to);
  equal(hint.match, null);
  deepEqual(hint.blasts, [{ source: to, targets: [1, 8, 15, 22, 29, 36, 43] }]);
  const swap = playSwap(game, from, to);
  deepEqual(swap.steps[0].blasts, hint.blasts);
  equal(swap.game.status, 'won');
});

test('non-adjacent and nonmatching swaps preserve the turn', () => {
  const game = fixture();
  const wrapped = playSwap(game, 6, 7);
  equal(wrapped.valid, false);
  equal(wrapped.swappedBoard, null);
  const unmatched = playSwap(game, 0, 1);
  equal(unmatched.valid, false);
  equal(unmatched.game, game);
  deepEqual(unmatched.steps, []);
  equal(unmatched.swappedBoard[0].type, game.board[1].type);
});

const directionalPowerCases = [
  {
    name: 'four horizontally creates a beam that clears the destination row',
    power: 'row',
    roseTiles: [21, 22, 24, 30],
    matchSwap: [23, 30],
    activationOffset: SIZE,
    cleared: [28, 29, 30, 31, 32, 33, 34],
  },
  {
    name: 'four vertically creates a beam that clears the destination column',
    power: 'column',
    roseTiles: [2, 9, 23, 17],
    matchSwap: [17, 16],
    activationOffset: 1,
    cleared: [3, 10, 17, 24, 31, 38, 45],
  },
  {
    name: 'an intersecting match creates a burst that clears a 3×3 square',
    power: 'burst',
    roseTiles: [22, 23, 17, 10, 25],
    matchSwap: [25, 24],
    activationOffset: 1,
    cleared: [17, 18, 19, 24, 25, 26, 31, 32, 33],
  },
];

for (const { name, power, roseTiles, matchSwap, activationOffset, cleared } of directionalPowerCases) {
  test(name, () => {
    const game = fixture();
    for (const tile of roseTiles) game.board[tile].type = 'rose';

    const match = playSwap(game, ...matchSwap);
    ok(match.valid);
    deepEqual(match.steps[0].created.map((special) => special.power), [power]);

    const from = match.game.board.findIndex((cell) => cell.power === power);
    ok(from >= 0);
    const destination = from + activationOffset;
    const activation = playSwap(match.game, from, destination);
    ok(activation.valid);
    deepEqual(activation.steps[0].triggered, [{ index: destination, power }]);
    deepEqual(activation.steps[0].cleared.toSorted((a, b) => a - b), cleared);
  });
}

test('five in a line creates a prism that clears the color it swaps with', () => {
  const game = fixture();
  for (const index of [21, 22, 24, 25, 30]) game.board[index].type = 'rose';
  const match = playSwap(game, 23, 30);
  deepEqual(match.steps[0].created, [{ index: 23, power: 'prism' }]);

  const prism = match.game.board.findIndex((cell) => cell.power === 'prism');
  const neighbor = prism + 1;
  const color = match.game.board[neighbor].type;
  const blast = playSwap(match.game, prism, neighbor);
  ok(blast.valid);
  for (const [index, cell] of blast.swappedBoard.entries()) {
    if (cell.type === color) ok(blast.steps[0].cleared.includes(index));
  }
});

test('a blast triggers powers it hits and clears frost from board slots', () => {
  const game = fixture();
  game.board[0] = { ...game.board[0], power: 'row', frost: true };
  game.board[9] = { ...game.board[9], power: 'burst' };
  game.board[17] = { ...game.board[17], frost: true };

  const move = playSwap(game, 0, 7);
  ok(move.valid);
  equal(move.swappedBoard[0].frost, true);
  equal(move.swappedBoard[7].frost, false);
  deepEqual(move.steps[0].triggered, [{ index: 7, power: 'row' }, { index: 9, power: 'burst' }]);
  deepEqual(move.steps[0].frostCleared, [17]);
  equal(move.steps[0].board[0].frost, true);
  equal(move.steps[0].board[17].frost, false);
  equal(move.steps[0].remaining.frost, 1);
});

test('a stalled board is reshuffled without moving the remaining frost', () => {
  const gameWithSeed = createGame(1, 194);
  const level = levelForSavedBoard(1, gameWithSeed.board);
  const opening = { ...gameWithSeed, level, moves: level.moves, remaining: level.goals,
    board: gameWithSeed.board.map(cell => ({ ...cell, frost: true })) };
  let game = { ...opening, remaining: { ...opening.remaining, rose: 1000 } };
  let shuffle;
  let previous;
  while (game.status === 'playing' && !shuffle) {
    const move = playSwap(game, ...findHint(game.board, game.remaining));
    [previous, shuffle] = move.steps.at(-1).shuffled ? move.steps.slice(-2) : [];
    game = move.game;
  }

  ok(shuffle);
  ok(previous.board.some((cell) => cell.frost));
  deepEqual(shuffle.board.map((cell) => cell.frost), previous.board.map((cell) => cell.frost));
  equal(shuffle.score, previous.score);
  ok(findHint(shuffle.board, game.remaining));
});
