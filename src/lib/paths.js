import order from '../../puzzles/order.json' with { type: 'json' };

/** A bug's address: its number and its folder name in puzzles/, such as /bugs/12-cold-store-check/. */
export const bugPath = (n) => `/bugs/${n}-${order[n - 1]}/`;
