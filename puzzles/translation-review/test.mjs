class FakeElement {
  constructor(tag, dataset = {}, children = []) {
    Object.assign(this, { tag, dataset, children, parent: null, inert: false, listeners: [] });
    for (const child of children) child.parent = this;
  }
  matches(selector) {
    const [, tag, attribute] = selector.match(/^(\w*)(?:\[data-(\w+)\])?$/);
    return (!tag || tag === this.tag) && (!attribute || attribute in this.dataset);
  }
  closest(selector) {
    return this.matches(selector) ? this : this.parent?.closest(selector) ?? null;
  }
  remove() {
    this.parent.children = this.parent.children.filter((child) => child !== this);
    this.parent = null;
  }
  addEventListener(type, listener) { this.listeners.push(listener); }
}

export default async function ({ load, assert }) {
  const saved = [];
  let fails = false;
  const { setUpReviewQueue } = await load({
    modules: {
      './translations-api.js': {
        saveVerdict: async (...args) => {
          if (fails) throw new Error('offline');
          saved.push(args);
        },
      },
    },
  });

  const button = (verdict) => new FakeElement('button', { verdict }, [
    new FakeElement('svg', {}, [new FakeElement('path')]),
  ]);
  const rows = ['81', '82', '83'].map((id) =>
    new FakeElement('li', { id }, [new FakeElement('p'), button('approve'), button('reject')]));
  const list = new FakeElement('ul', {}, rows);
  const status = { textContent: '' };
  setUpReviewQueue(list, status);
  const click = (target) => Promise.all(list.listeners.map((listener) => listener({ target })));
  const [first, second, third] = rows;

  await click(first.children[0]);
  await click(list);
  assert.deepEqual(saved, []);

  await click(first.children[1]);
  assert.deepEqual(saved, [['81', 'approve']]);
  assert.equal(status.textContent, '2 left to review');

  fails = true;
  await click(second.children[2]);
  assert.equal(second.inert, false);
  assert.equal(status.textContent, 'Not saved. Please try again.');

  fails = false;
  await click(second.children[2].children[0]);
  await click(third.children[1].children[0].children[0]);
  assert.deepEqual(saved, [['81', 'approve'], ['82', 'reject'], ['83', 'approve']]);
  assert.equal(status.textContent, '0 left to review');
}
