export default async function ({ load, assert }) {
  const { setUpPhotos } = await load();
  const button = () => ({ addEventListener(type, callback) { if (type === 'click') this.click = callback; } });
  const parts = { img: {}, '.counter': {}, '.next': button(), '.previous': button() };
  const photos = ['hall', 'kitchen', 'bath', 'bedroom', 'balcony'].map((name) => ({
    url: `/${name}.webp`, description: name,
  }));
  setUpPhotos({ querySelector: (selector) => parts[selector] }, photos);
  const shown = () => [parts.img.src, parts.img.alt, parts['.counter'].textContent];

  for (const name of ['kitchen', 'bath', 'bedroom', 'balcony', 'hall']) {
    parts['.next'].click();
    assert.equal(parts.img.alt, name);
  }
  assert.deepEqual(shown(), ['/hall.webp', 'hall', '1 of 5']);
  assert.doesNotThrow(() => parts['.previous'].click());
  assert.deepEqual(shown(), ['/balcony.webp', 'balcony', '5 of 5']);
  parts['.previous'].click();
  assert.deepEqual(shown(), ['/bedroom.webp', 'bedroom', '4 of 5']);
}
