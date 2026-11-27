import { CHAPTERS } from './journey.js?v=1';

export const ingredients = [
  { id: 'beef', label: 'Beef' },
  { id: 'tofu', label: 'Tofu' },
  { id: 'bokchoy', label: 'Bok choy' },
  { id: 'pepper', label: 'Peppers' },
  { id: 'mushroom', label: 'Mushrooms' },
  { id: 'scallion', label: 'Scallions' },
  { id: 'ginger', label: 'Ginger' },
  { id: 'chili', label: 'Chili' },
  { id: 'egg', label: 'Egg' },
];

export const eggOrdersStart = 46;

const menu = [
  ['Beef & Peppers', 'beef', 'pepper', 'scallion', 'ginger', 'chili', 'mushroom'],
  ['Mushroom Tofu', 'tofu', 'mushroom', 'ginger', 'bokchoy', 'scallion', 'chili'],
  ['Ginger Greens', 'bokchoy', 'ginger', 'scallion', 'mushroom', 'pepper', 'chili'],
  ['Chili Beef', 'beef', 'chili', 'mushroom', 'pepper', 'ginger', 'scallion'],
  ['Tofu & Peppers', 'tofu', 'pepper', 'scallion', 'chili', 'bokchoy', 'ginger'],
  ['Beef & Greens', 'beef', 'bokchoy', 'ginger', 'scallion', 'mushroom', 'chili'],
  ['Chili Tofu', 'tofu', 'chili', 'pepper', 'bokchoy', 'scallion', 'mushroom'],
  ['Mushroom Greens', 'mushroom', 'bokchoy', 'scallion', 'ginger', 'chili', 'pepper'],
];

export function wokShift(level) {
  const first = CHAPTERS[1].level;
  const last = CHAPTERS[2].level - 1;
  const progress = Math.max(0, Math.min(1, (level - first) / (last - first)));
  const ingredientCount = level < 60 ? 3 : level < 113 ? 4 : 5;
  const goal = level < 78 ? 5 : level < 135 ? 6 : 7;
  const count = level < 78 ? 7 : 8;
  const offset = Math.max(0, level - first);
  const teachingEggs = level >= eggOrdersStart && level < 60;
  const eggOrderSlots = level < eggOrdersStart ? []
    : level < 91 ? [1, 4] : level < 135 ? [1, 3, 6] : [1, 3, 5, 7];
  const orders = Array.from({ length: count }, (_, index) => {
    // The first shifts with eggs use the same stir-fry to teach both yolk timings.
    const recipeIndex = teachingEggs && index === 4 ? 1 : index;
    const [name, ...options] = menu[(offset * 5 + recipeIndex * 3) % menu.length];
    const noChili = level >= 82 && options.slice(0, ingredientCount).includes('chili') && (offset + index) % 3 === 0;
    const recipe = (noChili ? options.filter(id => id !== 'chili') : options).slice(0, ingredientCount);
    const eggIndex = eggOrderSlots.indexOf(index);
    const egg = eggIndex === -1 ? null : (eggIndex + (teachingEggs ? 0 : offset)) % 2 === 0 ? 'runny' : 'firm';
    return {
      name: noChili && name.startsWith('Chili ') ? name.slice(6) + ' Stir-Fry' : name,
      ingredients: egg ? [...recipe, 'egg'] : recipe,
      egg,
      noChili,
      guest: (offset + index * 3) % 4,
    };
  });
  const readyAt = Math.round(1150 + progress * 400);
  return {
    goal,
    orders,
    patience: Math.round(16_500 - progress * 7300),
    readyAt,
    burnedAt: readyAt + Math.round(3100 - progress * 1850),
    eggTiming: {
      setAt: Math.round(520 + progress * 100),
      firmAt: Math.round(1240 - progress * 110),
      overcookedAt: Math.round(2940 - progress * 790),
    },
    teachingEggs,
    queue: level >= 97,
  };
}

export function wokHeat(shift, cookTime, sinceLastAddition) {
  if (cookTime >= shift.burnedAt) return 'burned';
  if (cookTime < shift.readyAt || sinceLastAddition < 310) return 'warming';
  return 'ready';
}

export function eggHeat(shift, cookTime) {
  const { setAt, firmAt, overcookedAt } = shift.eggTiming;
  if (cookTime >= overcookedAt) return 'overcooked';
  if (cookTime >= firmAt) return 'firm';
  if (cookTime >= setAt) return 'runny';
  return 'unset';
}

export function judgeWokOrder(order, selected, heat, eggState = 'none') {
  if (order.noChili && selected.has('chili')) return 'They asked for no chili.';
  if (selected.size !== order.ingredients.length || order.ingredients.some(id => !selected.has(id))) {
    return 'The ingredients didn’t match.';
  }
  if (heat === 'burned') return 'The dish burned.';
  if (heat !== 'ready') return 'The dish needed more time.';
  if (order.egg) {
    if (eggState === 'overcooked') return 'The egg overcooked.';
    if (eggState === 'unset') return 'The egg white hadn’t set.';
    if (eggState !== order.egg) {
      return order.egg === 'runny' ? 'They wanted a runny yolk.' : 'They wanted the yolk well done.';
    }
  }
  return '';
}
