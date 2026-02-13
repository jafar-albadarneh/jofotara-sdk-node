import { ValidationConfig } from '../traits/validationConfig.js';
import { normalizeXml } from '../traits/xmlHelper.js';

export class InvoiceTotals extends ValidationConfig {
  private taxExclusiveAmount = 0.0;
  private taxInclusiveAmount = 0.0;
  private discountTotalAmount = 0.0;
  private taxTotalAmount = 0.0;
  private payableAmount = 0.0;

  getPayableAmount(): number { return this.payableAmount; }

  setTaxExclusiveAmount(amount: number): this {
    if (this.validationsEnabled && amount < 0) throw new Error('Tax exclusive amount cannot be negative');
    this.taxExclusiveAmount = Number(amount.toFixed(9));
    return this;
  }

  setTaxInclusiveAmount(amount: number): this {
    if (this.validationsEnabled) {
      if (amount < 0) throw new Error('Tax inclusive amount cannot be negative');
      if (amount < (this.taxExclusiveAmount - this.discountTotalAmount)) throw new Error('Tax inclusive amount cannot be less than tax exclusive amount');
    }
    this.taxInclusiveAmount = Number(amount.toFixed(9));
    return this;
  }

  setDiscountTotalAmount(amount: number | null = null): this {
    const val = amount ?? 0.0;
    if (this.validationsEnabled) {
      if (val < 0) throw new Error('Discount total amount cannot be negative');
      if (val > this.taxExclusiveAmount) throw new Error('Discount total amount cannot be greater than tax exclusive amount');
    }
    this.discountTotalAmount = Number(val.toFixed(9));
    return this;
  }

  setTaxTotalAmount(amount: number): this {
    if (this.validationsEnabled) {
      if (amount < 0) throw new Error('Tax total amount cannot be negative');
      if (this.taxInclusiveAmount > 0 && (this.taxExclusiveAmount - this.discountTotalAmount + amount) > this.taxInclusiveAmount) {
        throw new Error('Tax total amount would make tax inclusive amount invalid');
      }
    }
    this.taxTotalAmount = Number(amount.toFixed(9));
    return this;
  }

  setPayableAmount(amount: number): this {
    if (this.validationsEnabled) {
      if (amount < 0) throw new Error('Payable amount cannot be negative');
      if (this.taxInclusiveAmount > 0 && amount < (this.taxInclusiveAmount - this.discountTotalAmount)) {
        throw new Error('Payable amount cannot be less than tax inclusive amount minus discounts');
      }
    }
    this.payableAmount = Number(amount.toFixed(9));
    return this;
  }

  toXml(): string {
    if (this.validationsEnabled) {
      if (this.taxInclusiveAmount === 0) throw new Error('Tax inclusive amount is required');
      if (this.taxExclusiveAmount === 0) throw new Error('Tax exclusive amount is required');
      if (this.payableAmount === 0) throw new Error('Payable amount is required');
    }
    const xml: string[] = [];

    if (this.discountTotalAmount > 0) {
      xml.push('<cac:AllowanceCharge>');
      xml.push('    <cbc:ChargeIndicator>false</cbc:ChargeIndicator>');
      xml.push('    <cbc:AllowanceChargeReason>discount</cbc:AllowanceChargeReason>');
      xml.push(`    <cbc:Amount currencyID="JO">${this.discountTotalAmount.toFixed(9)}</cbc:Amount>`);
      xml.push('</cac:AllowanceCharge>');
    }

    xml.push('<cac:TaxTotal>');
    xml.push(`    <cbc:TaxAmount currencyID="JO">${this.taxTotalAmount.toFixed(9)}</cbc:TaxAmount>`);
    xml.push('</cac:TaxTotal>');

    xml.push('<cac:LegalMonetaryTotal>');
    xml.push(`    <cbc:TaxExclusiveAmount currencyID="JO">${this.taxExclusiveAmount.toFixed(9)}</cbc:TaxExclusiveAmount>`);
    xml.push(`    <cbc:TaxInclusiveAmount currencyID="JO">${this.taxInclusiveAmount.toFixed(9)}</cbc:TaxInclusiveAmount>`);
    if (this.discountTotalAmount > 0) {
      xml.push(`    <cbc:AllowanceTotalAmount currencyID="JO">${this.discountTotalAmount.toFixed(9)}</cbc:AllowanceTotalAmount>`);
    }
    xml.push(`    <cbc:PayableAmount currencyID="JO">${this.payableAmount.toFixed(9)}</cbc:PayableAmount>`);
    xml.push('</cac:LegalMonetaryTotal>');

    return normalizeXml(xml.join('\n'));
  }

  toArray(): Record<string, number> {
    return {
      taxExclusiveAmount: this.taxExclusiveAmount,
      taxInclusiveAmount: this.taxInclusiveAmount,
      discountTotalAmount: this.discountTotalAmount,
      taxTotalAmount: this.taxTotalAmount,
      payableAmount: this.payableAmount
    };
  }

  validateSection(): void {
    if (!this.validationsEnabled) return;
    if (this.taxInclusiveAmount === 0) throw new Error('Tax inclusive amount is required');
    if (this.taxExclusiveAmount === 0) throw new Error('Tax exclusive amount is required');
    if (this.payableAmount === 0) throw new Error('Payable amount is required');
    if (this.taxInclusiveAmount < this.taxExclusiveAmount - this.discountTotalAmount) throw new Error('Tax inclusive amount cannot be less than tax exclusive amount');
    if (this.payableAmount < (this.taxInclusiveAmount - this.discountTotalAmount)) throw new Error('Payable amount cannot be less than tax inclusive amount minus allowances');
  }
}
