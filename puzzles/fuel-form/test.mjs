export default async function ({ load, assert }) {
  const { watchFuelForm } = await load();
  const litres = Object.assign(new EventTarget(), { value: '', dataset: { tankSize: '60' } });
  Object.defineProperty(litres, 'validity', {
    get: () => ({ valid: litres.value !== '' && Number(litres.value) >= 1 }),
  });
  const save = { disabled: false };
  const hint = { textContent: '' };
  watchFuelForm({ elements: { litres, save }, querySelector: () => hint });
  const type = (value) => {
    litres.value = value;
    litres.dispatchEvent(new Event('input'));
    return [hint.textContent, save.disabled];
  };

  assert.equal(save.disabled, true);
  const tooMuch = 'This tank only holds 60 litres.';
  assert.deepEqual(type('42.5'), ['', false]);
  assert.deepEqual(type('7'), ['', false]);
  assert.deepEqual(type('60'), ['', false]);
  assert.deepEqual(type('100'), [tooMuch, true]);
  assert.deepEqual(type('0'), ['', true]);
}
