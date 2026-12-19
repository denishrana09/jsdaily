export default async function ({ load, assert }) {
  const { setUpAdoptionForm } = await load();
  let focused = null;
  const makeField = (name) => ({
    name,
    value: '',
    invalid: null,
    nextElementSibling: { textContent: '' },
    setAttribute(attribute, value) { this.invalid = value; },
    matches() { return this.invalid === 'true'; },
    focus() { focused = name; },
  });
  const names = ['fullName', 'email', 'hoursAlone'];
  const elements = Object.fromEntries(names.map((name) => [name, makeField(name)]));
  const form = Object.assign(new EventTarget(), { elements });
  setUpAdoptionForm(form);

  const send = (...values) => {
    names.forEach((name, i) => { elements[name].value = values[i]; });
    focused = null;
    const sent = form.dispatchEvent(new Event('submit', { cancelable: true }));
    const marked = names.filter((name) => elements[name].nextElementSibling.textContent !== '');
    return { sent, marked, focused };
  };

  assert.deepEqual(send('Ana Ruiz', 'ana@example.com', '10'), { sent: true, marked: [], focused: null });
  assert.deepEqual(send('Ana Ruiz', 'ana@example.com', '11'),
    { sent: false, marked: ['hoursAlone'], focused: 'hoursAlone' });
  assert.deepEqual(send(' ', '', ''), { sent: false, marked: names, focused: 'fullName' });
}
