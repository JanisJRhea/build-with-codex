'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 7, sku: 'SKU-7', name: 'Example item', hsn: '0713', price: 165, stock, reserved };
}

function orderItem(qty) {
  return { id: 7, sku: 'SKU-7', name: 'Example item', hsn: '0713', price: 165, qty };
}

test('CURRENT BEHAVIOUR: inventory.check allows buying exactly the last sellable unit', () => {
  const products = [product(1, 0)];
  const result = inventory.check(products, [orderItem(1)]);
  assert.equal(inventory.getSellableStock(products[0]), 1);
  assert.equal(result.ok, true);
});

test('CURRENT BEHAVIOUR: inventory.check rejects quantity above stock and accepts zero', () => {
  const products = [product(1, 0)];
  assert.equal(inventory.check(products, [orderItem(2)]).ok, false);
  assert.equal(inventory.check(products, [orderItem(0)]).ok, true);
});

test('CURRENT BEHAVIOUR: reserved stock is excluded from sellable quantity', () => {
  const p = product(4, 3);
  assert.equal(inventory.getSellableStock(p), 1);
  assert.equal(inventory.check([p], [orderItem(1)]).ok, true);
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores stock for route-shaped line items', () => {
  const db = {
    products: [product(5, 2)],
    orders: [{ id: 55, status: 'pending', paymentMode: 'cash', items: [orderItem(2)], total: 330 }]
  };
  const productBefore = { stock: db.products[0].stock, reserved: db.products[0].reserved };
  inventory.reserve(db.products, db.orders[0].items);
  const productAfterReserve = { stock: db.products[0].stock, reserved: db.products[0].reserved };
  const result = orders.cancel(db, 55, 'test');
  const productAfterCancel = { stock: db.products[0].stock, reserved: db.products[0].reserved };

  assert.equal(result.ok, true);
  assert.deepEqual(productBefore, { stock: 5, reserved: 2 });
  assert.deepEqual(productAfterReserve, { stock: 3, reserved: 2 });
  assert.deepEqual(productAfterCancel, { stock: 5, reserved: 2 });
});

test('last sellable unit can be bought, but quantity above sellable stock is rejected', () => {
  const products = [product(1, 0)];
  assert.equal(inventory.check(products, [orderItem(1)]).ok, true);
  assert.equal(inventory.check(products, [orderItem(2)]).ok, false);

  const reservedProduct = product(4, 3);
  assert.equal(inventory.check([reservedProduct], [orderItem(1)]).ok, true);
  assert.equal(inventory.check([reservedProduct], [orderItem(2)]).ok, false);
});

test('cancelling a pending order restores stock exactly once', () => {
  const db = {
    products: [product(5, 2)],
    orders: [{ id: 55, status: 'pending', paymentMode: 'cash', items: [orderItem(2)], total: 330 }]
  };
  inventory.reserve(db.products, db.orders[0].items);
  assert.deepEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, { stock: 3, reserved: 2 });

  const firstCancel = orders.cancel(db, 55, 'test');
  assert.equal(firstCancel.ok, true);
  assert.deepEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, { stock: 5, reserved: 2 });

  const secondCancel = orders.cancel(db, 55, 'test again');
  assert.equal(secondCancel.ok, false);
  assert.deepEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, { stock: 5, reserved: 2 });
});
