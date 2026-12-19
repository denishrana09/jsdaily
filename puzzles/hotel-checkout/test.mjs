export default async function ({ load, assert }) {
  const { checkOut } = await load();
  const pay = (amount, more) => ({ amount, status: 'captured', ...more });
  const paidInFull = { done: true, note: 'Paid in full' };

  assert.deepEqual(checkOut({ total: 120 }, [pay(80), pay(50), pay(30, { status: 'declined' })]), paidInFull);
  assert.deepEqual(checkOut({ total: 120 }, [pay(100), pay(20.5, { refund: true })]), {
    done: false, note: '€40.50 left to pay',
  });
  assert.deepEqual(checkOut({ total: 120 }, [pay(119.99)]), { done: false, note: '€0.01 left to pay' });
  assert.deepEqual(checkOut({ total: 120, invoiceTo: 'Acme' }, []), { done: true, note: 'Invoice goes to Acme' });
  assert.deepEqual(checkOut({ total: 210.3 }, [pay(70.1), pay(70.1), pay(70.1)]), paidInFull);
}
