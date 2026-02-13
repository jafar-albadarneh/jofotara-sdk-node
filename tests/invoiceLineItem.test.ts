import { describe, it, expect } from 'vitest';
import { InvoiceLineItem } from '../src/sections/invoiceLineItem.js';

describe('InvoiceLineItem', () => {
  it('calculates tax and totals', () => {
    const item = new InvoiceLineItem('1');
    item.setQuantity(2).setUnitPrice(100).setDescription('Widget').tax(16);
    expect(item.getTaxAmount()).toBeCloseTo(32);
    expect(item.getTaxInclusiveAmount()).toBeCloseTo(232);
  });
});
