'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

const cases = [
  {
    name: 'order #1001: 5% and 12% HSN items, no coupon',
    coupon: '',
    items: [
      { name: 'Unpolished Toor Dal 1kg', sku: 'GRN-002', hsn: '0713', price: 165, qty: 2, gstRate: undefined },
      { name: 'Pasteurized Table Butter 500g', sku: 'DRY-002', hsn: '0405', price: 260, qty: 1, gstRate: undefined }
    ],
    checkout: { subtotal: 590, discount: 0, tax: 47.7, total: 637.7 },
    invoice: { subtotal: 590, discount: 0, tax: 47.7, cgst: 23.85, sgst: 23.85, total: 637.7, rates: [5, 12] }
  },
  {
    name: 'order #1002: SAVE10',
    coupon: 'SAVE10',
    items: [
      { name: 'Indrayani Basmati Rice 5kg', sku: 'GRN-001', hsn: '1006', price: 640, qty: 1, gstRate: undefined },
      { name: 'Cold-Pressed Sunflower Oil 1L', sku: 'OIL-001', hsn: '1512', price: 190, qty: 2, gstRate: undefined }
    ],
    checkout: { subtotal: 1020, discount: 102, tax: 45.9, total: 963.9 },
    invoice: { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9, rates: [5, 5] }
  },
  {
    name: 'order #1004: SAVE10 capped at ₹150 by checkout',
    coupon: 'SAVE10',
    items: [
      { name: 'Cold-Pressed Groundnut Oil 5L', sku: 'OIL-002', hsn: '1508', price: 1120, qty: 2, gstRate: undefined }
    ],
    checkout: { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 },
    invoice: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5, rates: [5] }
  },
  {
    name: 'order #1008: all 18%, no coupon',
    coupon: '',
    items: [
      { name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', hsn: '0902', price: 140, qty: 1, gstRate: undefined },
      { name: 'Kokum Sherbet Concentrate 750ml', sku: 'BEV-003', hsn: '2106', price: 180, qty: 2, gstRate: undefined }
    ],
    checkout: { subtotal: 500, discount: 0, tax: 90, total: 590 },
    invoice: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590, rates: [18, 18] }
  }
];

for (const scenario of cases) {
  test(`CURRENT BEHAVIOUR: ${scenario.name}`, () => {
    const order = { items: scenario.items, coupon: scenario.coupon };
    const invoiceFigures = invoice.computeInvoiceFigures(order);
    const checkoutFigures = pricing.computeTotals(scenario.items, scenario.coupon);

    assert.deepEqual({
      subtotal: checkoutFigures.subtotal,
      discount: checkoutFigures.discount,
      tax: checkoutFigures.tax,
      total: checkoutFigures.total
    }, scenario.checkout);

    assert.deepEqual({
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total,
      rates: invoiceFigures.rows.map(row => row.gstPercent)
    }, scenario.invoice);
  });
}

for (const scenario of cases) {
  test(`invoice matches checkout for ${scenario.name}`, () => {
    const invoiceFigures = invoice.computeInvoiceFigures({ items: scenario.items, coupon: scenario.coupon });
    const checkoutFigures = pricing.computeTotals(scenario.items, scenario.coupon);

    assert.deepEqual({
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      total: invoiceFigures.total,
      lines: invoiceFigures.rows.map(row => ({ gstPercent: row.gstPercent, lineTax: row.lineTax }))
    }, {
      subtotal: checkoutFigures.subtotal,
      discount: checkoutFigures.discount,
      tax: checkoutFigures.tax,
      total: checkoutFigures.total,
      lines: checkoutFigures.lines.map(line => ({ gstPercent: line.gstPercent, lineTax: line.tax }))
    });
  });
}
