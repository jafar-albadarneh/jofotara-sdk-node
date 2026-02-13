import { ValidationConfig } from '../traits/validationConfig.js';
import { escapeXml, normalizeXml } from '../traits/xmlHelper.js';

export class InvoiceLineItem extends ValidationConfig {
  private quantity?: number;
  private unitPrice?: number;
  private discount = 0.0;
  private description?: string;
  private taxCategory = 'S';
  private taxPercent = 16.0;
  private unitCode = 'PCE';

  constructor(private id: string) { super(); }

  setQuantity(quantity: number): this {
    if (this.validationsEnabled && quantity <= 0) throw new Error('Quantity must be greater than 0');
    this.quantity = quantity; return this;
  }
  setUnitPrice(price: number): this {
    if (this.validationsEnabled && price < 0) throw new Error('Unit price cannot be negative');
    this.unitPrice = price; return this;
  }
  setDiscount(amount: number): this {
    if (this.validationsEnabled) {
      if (amount < 0) throw new Error('Discount amount cannot be negative');
      if (this.quantity != null && this.unitPrice != null && amount > (this.quantity * this.unitPrice)) {
        throw new Error('Discount cannot be greater than total amount');
      }
    }
    this.discount = amount; return this;
  }
  setDescription(description: string): this {
    if (this.validationsEnabled && !description) throw new Error('Description cannot be empty');
    this.description = description; return this;
  }

  taxExempted(): this { return this.setTaxCategory('Z'); }
  zeroTax(): this { return this.setTaxCategory('O'); }
  tax(rate: number): this { return this.setTaxCategory('S', rate); }

  getDiscount(): number { return this.discount; }

  setTaxCategory(category: 'Z'|'O'|'S', percent?: number): this {
    const valid = ['Z','O','S'];
    if (!valid.includes(category)) throw new Error('Tax category must be Z, O, or S');
    if (category === 'S') {
      if (percent == null) throw new Error('Tax percentage is required for standard rate category');
      if (percent <= 0) throw new Error('Invalid tax rate for standard category');
      this.taxPercent = percent;
    } else {
      this.taxPercent = 0;
    }
    this.taxCategory = category;
    return this;
  }

  getAmountBeforeDiscount(): number {
    if (this.quantity == null) throw new Error('Quantity is required to calculate tax exclusive amount');
    if (this.unitPrice == null) throw new Error('Unit price is required to calculate tax exclusive amount');
    return this.quantity * this.unitPrice;
  }

  getAmountAfterDiscount(): number {
    if (this.quantity == null) throw new Error('Quantity is required to calculate tax exclusive amount');
    if (this.unitPrice == null) throw new Error('Unit price is required to calculate tax exclusive amount');
    return (this.quantity * this.unitPrice) - this.discount;
  }

  getTaxAmount(): number {
    const amt = this.getAmountAfterDiscount();
    return this.taxCategory === 'S' ? amt * (this.taxPercent / 100) : 0;
  }

  getTaxInclusiveAmount(): number {
    return this.getAmountAfterDiscount() + this.getTaxAmount();
  }

  toXml(): string {
    if (this.quantity == null) throw new Error('Quantity is required');
    if (this.unitPrice == null) throw new Error('Unit price is required');
    if (this.description == null) throw new Error('Description is required');

    const taxAmount = this.getTaxAmount();
    const taxInclusiveAmount = this.getTaxInclusiveAmount();
    const taxExclusiveAmount = this.getAmountAfterDiscount();

    const xml: string[] = [];
    xml.push('<cac:InvoiceLine>');
    xml.push(`    <cbc:ID>${escapeXml(this.id)}</cbc:ID>`);
    xml.push(`    <cbc:InvoicedQuantity unitCode="${escapeXml(this.unitCode)}">${this.quantity.toFixed(9)}</cbc:InvoicedQuantity>`);
    xml.push(`    <cbc:LineExtensionAmount currencyID="JO">${taxExclusiveAmount.toFixed(9)}</cbc:LineExtensionAmount>`);
    xml.push('    <cac:TaxTotal>');
    xml.push(`        <cbc:TaxAmount currencyID="JO">${taxAmount.toFixed(9)}</cbc:TaxAmount>`);
    xml.push(`        <cbc:RoundingAmount currencyID="JO">${taxInclusiveAmount.toFixed(9)}</cbc:RoundingAmount>`);
    xml.push('        <cac:TaxSubtotal>');
    xml.push(`            <cbc:TaxAmount currencyID="JO">${taxAmount.toFixed(9)}</cbc:TaxAmount>`);
    xml.push('            <cac:TaxCategory>');
    xml.push(`                <cbc:ID schemeAgencyID="6" schemeID="UN/ECE 5305">${escapeXml(this.taxCategory)}</cbc:ID>`);
    xml.push(`                <cbc:Percent>${this.taxPercent.toFixed(9)}</cbc:Percent>`);
    xml.push('                <cac:TaxScheme>');
    xml.push('                    <cbc:ID schemeAgencyID="6" schemeID="UN/ECE 5153">VAT</cbc:ID>');
    xml.push('                </cac:TaxScheme>');
    xml.push('            </cac:TaxCategory>');
    xml.push('        </cac:TaxSubtotal>');
    xml.push('    </cac:TaxTotal>');
    xml.push('    <cac:Item>');
    xml.push(`        <cbc:Name>${escapeXml(this.description)}</cbc:Name>`);
    xml.push('    </cac:Item>');
    xml.push('    <cac:Price>');
    xml.push(`        <cbc:PriceAmount currencyID="JO">${this.unitPrice.toFixed(9)}</cbc:PriceAmount>`);
    xml.push('        <cac:AllowanceCharge>');
    xml.push('            <cbc:ChargeIndicator>false</cbc:ChargeIndicator>');
    xml.push('            <cbc:AllowanceChargeReason>DISCOUNT</cbc:AllowanceChargeReason>');
    xml.push(`            <cbc:Amount currencyID="JO">${this.discount.toFixed(9)}</cbc:Amount>`);
    xml.push('        </cac:AllowanceCharge>');
    xml.push('    </cac:Price>');
    xml.push('</cac:InvoiceLine>');

    return normalizeXml(xml.join('\n'));
  }

  toArray(): Record<string, any> {
    return {
      id: this.id,
      quantity: this.quantity ?? null,
      unitPrice: this.unitPrice ?? null,
      discount: this.discount,
      description: this.description ?? null,
      taxCategory: this.taxCategory,
      taxPercent: this.taxPercent,
      unitCode: this.unitCode
    };
  }

  validateSection(): void {
    if (!this.validationsEnabled) return;
    if (this.quantity == null) throw new Error('Item quantity is required');
    if (this.unitPrice == null) throw new Error('Item unit price is required');
    if (this.description == null) throw new Error('Item description is required');
    if (this.quantity <= 0) throw new Error('Item quantity must be greater than 0');
    if (this.unitPrice < 0) throw new Error('Item unit price cannot be negative');
    if (this.discount < 0) throw new Error('Item discount cannot be negative');
    if (this.discount > (this.quantity * this.unitPrice)) throw new Error('Item discount cannot be greater than total amount');
    if (!['S','Z','O'].includes(this.taxCategory)) throw new Error('Invalid tax category');
    if (this.taxCategory === 'S' && (this.taxPercent <= 0 || this.taxPercent > 16)) {
      throw new Error('Tax percentage must be between 0 and 16 for standard rate');
    }
  }
}
