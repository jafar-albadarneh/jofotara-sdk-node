import { describe, it, expect } from 'vitest';
import { JoFotaraService } from '../src/jofotaraService.js';

function buildService() {
  const svc = new JoFotaraService('id', 'secret');
  svc.basicInformation()
    .setInvoiceId('INV-1')
    .setUuid('123e4567-e89b-12d3-a456-426614174000')
    .setIssueDate('16-02-2025')
    .setInvoiceType('general_sales')
    .cash();
  svc.sellerInformation().setName('Seller').setTin('123456');
  svc.customerInformation().setId('987654', 'TIN').setName('Customer');
  svc.supplierIncomeSource('123456');
  svc.itemsSection().addItem('1').setQuantity(1).setUnitPrice(100).setDescription('Item').tax(16);
  svc.invoiceTotalsSection();
  return svc;
}

describe('JoFotaraService', () => {
  it('generates XML and base64', () => {
    const svc = buildService();
    const xml = svc.generateXml();
    expect(xml).toContain('<cbc:UBLVersionID>2.1</cbc:UBLVersionID>');
    const b64 = svc.encodeInvoice();
    expect(b64.length).toBeGreaterThan(10);
  });
});
