export default async function ({ load, assert }) {
  const saved = new Map();
  const { setUpOrderChime } = await load({
    globals: {
      localStorage: {
        getItem: (key) => saved.get(key) ?? null,
        setItem: (key, value) => { saved.set(key, String(value)); },
      },
    },
  });
  const openScreen = () => {
    const button = new EventTarget();
    const screen = { button, chimes: 0 };
    screen.newOrder = setUpOrderChime(button, () => { screen.chimes += 1; });
    screen.click = () => button.dispatchEvent(new Event('click'));
    return screen;
  };

  const first = openScreen();
  first.newOrder();
  assert.equal(first.button.textContent, 'Sound: on');
  assert.equal(first.chimes, 1);
  first.click();
  first.newOrder();
  assert.equal(first.button.textContent, 'Sound: off');
  assert.equal(first.chimes, 1);

  const second = openScreen();
  second.newOrder();
  assert.equal(second.button.textContent, 'Sound: off');
  assert.equal(second.chimes, 0);
  second.click();
  assert.equal(openScreen().button.textContent, 'Sound: on');
}
