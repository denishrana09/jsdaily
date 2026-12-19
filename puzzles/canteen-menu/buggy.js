import { dishes } from './dishes.js';

function memoize(fn) {
  const cache = new Map();
  return (...args) => {
    const key = JSON.stringify(args);
    if (!cache.has(key)) cache.set(key, fn(...args));
    return cache.get(key);
  };
}

export const safeDishes = memoize((course, allergens) =>
  dishes
    .filter((dish) => dish.course === course)
    .filter((dish) => !dish.allergens.some((name) => allergens.has(name)))
    .map((dish) => dish.title)
);
