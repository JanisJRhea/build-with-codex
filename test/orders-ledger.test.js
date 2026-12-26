'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function ordersDb() {
  return {
    orders: [
      { id: 1008, date: '15/03/2022' },
      { id: 1003, date: '30/01/2022' },
      { id: 1001, date: '28/12/2021' }
    ]
  };
}

function ledgerDb() {
  return {
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 505
  };
}

test('CURRENT BEHAVIOUR: orders.list sorts mixed DD/MM/YYYY dates newest first', () => {
  const result = orders.list(ordersDb());
  assert.deepEqual(result.map(order => order.date), ['15/03/2022', '30/01/2022', '28/12/2021']);
});

test('CURRENT BEHAVIOUR: YYYY-MM-DD from/to filters use calendar date boundaries', () => {
  const db = ordersDb();
  assert.deepEqual(orders.list(db, { from: '2022-02-01' }).map(order => order.date), ['15/03/2022']);
  assert.deepEqual(orders.list(db, { to: '2022-02-28' }).map(order => order.date), ['30/01/2022', '28/12/2021']);
  assert.deepEqual(orders.list(db, { from: '2022-02-01', to: '2022-02-28' }).map(order => order.date), []);
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey only rearranges the ISO-shaped input', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '15/03/2022');
});

test('CURRENT BEHAVIOUR: numeric settlement 500 changes Meera balance to 732.01', () => {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, 500, 'upi', 'test');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: string settlement "500" is converted before updating totalSettled', () => {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'test');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero and negative settlements are rejected', () => {
  const zeroDb = ledgerDb();
  const negativeDb = ledgerDb();
  assert.equal(ledger.recordSettlement(zeroDb, 1, 0, 'upi', '').ok, false);
  assert.equal(ledger.recordSettlement(negativeDb, 1, -1, 'upi', '').ok, false);
  assert.equal(zeroDb.settlements.length, 0);
  assert.equal(negativeDb.settlements.length, 0);
});

test('CURRENT BEHAVIOUR: non-numeric settlement is rejected without changing totals', () => {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, 'not-a-number', 'upi', 'test');
  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('orders sort by real date and filter YYYY-MM-DD ranges correctly', () => {
  const db = ordersDb();
  assert.deepEqual(orders.list(db).map(order => order.date), ['15/03/2022', '30/01/2022', '28/12/2021']);
  assert.deepEqual(orders.list(db, { from: '2022-02-01' }).map(order => order.date), ['15/03/2022']);
  assert.deepEqual(orders.list(db, { to: '2022-02-28' }).map(order => order.date), ['30/01/2022', '28/12/2021']);
  assert.deepEqual(orders.list(db, { from: '2022-02-01', to: '2022-02-28' }).map(order => order.date), []);
});

test('string settlement amounts are converted to numbers before updating Khata', () => {
  const settlementDb = ledgerDb();
  const settlement = ledger.recordSettlement(settlementDb, 1, '500', 'upi', 'test');
  assert.equal(settlement.ok, true);
  assert.equal(settlement.customer.totalSettled, 1700);
  assert.equal(settlement.customer.balance, 732.01);
  assert.equal(settlement.settlement.amount, 500);
});

test('invalid settlement amounts are rejected without changing the customer', () => {
  for (const amount of [0, -1, 'not-a-number', '', true]) {
    const invalidDb = ledgerDb();
    const result = ledger.recordSettlement(invalidDb, 1, amount, 'upi', 'test');
    assert.equal(result.ok, false);
    assert.equal(invalidDb.settlements.length, 0);
    assert.equal(invalidDb.customers[0].totalSettled, 1200);
  }
});
