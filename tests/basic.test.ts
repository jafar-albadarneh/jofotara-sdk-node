import { describe, it, expect } from 'vitest';
import { BasicInvoiceInformation } from '../src/sections/basicInvoiceInformation.js';

describe('BasicInvoiceInformation', () => {
  it('formats issue date and validates uuid', () => {
    const b = new BasicInvoiceInformation();
    b.setInvoiceId('INV-1')
      .setUuid('123e4567-e89b-12d3-a456-426614174000')
      .setIssueDate('16-02-2025')
      .setInvoiceType('general_sales')
      .cash();

    const xml = b.toXml();
    expect(xml).toContain('<cbc:IssueDate>2025-02-16</cbc:IssueDate>');
  });

  it('throws on invalid uuid', () => {
    const b = new BasicInvoiceInformation();
    b.setInvoiceId('INV-1').setUuid('bad').setIssueDate('16-02-2025').setInvoiceType('general_sales').cash();
    expect(() => b.validateSection()).toThrow('Invalid UUID format');
  });
});
