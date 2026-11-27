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
export const secondWokLevel = 97;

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
  const customerCount = 5;
  const offset = Math.max(0, level - first);
  const teachingEggs = level >= eggOrdersStart && level < 60;
  const eggOrderSlots = level < eggOrdersStart ? []
    : level < 91 ? [1, 4] : level < 135 ? [1, 2, 4] : [0, 1, 3, 4];
  const orders = Array.from({ length: customerCount }, (_, index) => {
    // The first shifts with eggs use the same stir-fry to teach both preparations.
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
  return {
    orders,
    duration: (120 - Math.round(progress * 60)) * 1000,
    cookTime: level < 60 ? 3_000 : level < secondWokLevel ? 4_000 : 5_000,
    waitGrace: (38 - Math.round(progress * 19)) * 1000,
    waitStep: (16 - Math.round(progress * 4)) * 1000,
    teachingEggs,
    stationCount: level >= secondWokLevel ? 2 : 1,
    queueSize: level >= secondWokLevel ? 2 : 1,
  };
}

export function eggDoneness(age) {
  if (age < 5_000) return 'raw';
  if (age < 15_000) return 'runny';
  return 'firm';
}

export function stirFryDoneness(shift, age) {
  if (age === null) return 'empty';
  return age < shift.cookTime ? 'cooking' : 'cooked';
}

export function rateWokOrder(shift, order, selected, eggState, waited, stirFryAge) {
  const missing = order.ingredients.filter(id => !selected.has(id)).length;
  const extras = selected.size - (order.ingredients.length - missing);
  const mixUps = Math.max(missing, extras);
  let deductions = mixUps;
  const notes = [];
  if (mixUps) {
    if (mixUps >= 2 && missing === order.ingredients.length) deductions = Math.max(3, mixUps);
    notes.push(order.noChili && selected.has('chili') ? 'They asked for no chili.' : 'The ingredients didn’t match.');
  }
  if (stirFryDoneness(shift, stirFryAge) === 'cooking') {
    deductions++;
    notes.push('The stir-fry needed more time.');
  }
  if (order.egg && selected.has('egg') && eggState !== order.egg) {
    if (eggState === 'raw') {
      deductions += 2;
      notes.push('The egg white hadn’t set.');
    } else {
      deductions++;
      notes.push(order.egg === 'runny' ? 'They wanted a runny yolk.' : 'They wanted the yolk well done.');
    }
  }
  if (waited >= shift.waitGrace) {
    deductions += 1 + Math.floor((waited - shift.waitGrace) / shift.waitStep);
    notes.push('They waited too long.');
  }
  return { stars: Math.max(1, 5 - deductions), notes };
}
