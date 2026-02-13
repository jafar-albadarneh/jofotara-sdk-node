import { ValidationConfig } from '../traits/validationConfig.js';
import { escapeXml, normalizeXml } from '../traits/xmlHelper.js';

export class SellerInformation extends ValidationConfig {
  private static defaults: { tin: string; name: string } | null = null;
  private tin!: string;
  private name!: string;

  constructor() {
    super();
    if (SellerInformation.defaults) {
      this.tin = SellerInformation.defaults.tin;
      this.name = SellerInformation.defaults.name;
    }
  }

  static configureDefaults(tin: string, name: string): void {
    if (tin.trim().length === 0) throw new Error('TIN cannot be empty');
    if (name.trim().length === 0) throw new Error('Seller name cannot be empty');
    SellerInformation.defaults = { tin, name };
  }

  static clearDefaults(): void {
    SellerInformation.defaults = null;
  }

  setTin(tin: string): this {
    if (this.validationsEnabled && tin.trim().length === 0) throw new Error('TIN cannot be empty');
    this.tin = tin; return this;
  }

  setName(name: string): this {
    if (this.validationsEnabled && name.trim().length === 0) throw new Error('Seller name cannot be empty');
    this.name = name; return this;
  }

  toArray(): { tin: string; name: string; countryCode: 'JO' } {
    if (!this.tin) throw new Error('Seller TIN is required');
    if (!this.name) throw new Error('Seller name is required');
    return { tin: this.tin, name: this.name, countryCode: 'JO' };
  }

  toXml(): string {
    const data = this.toArray();
    const xml: string[] = [];
    xml.push('<cac:AccountingSupplierParty>');
    xml.push('    <cac:Party>');
    xml.push('        <cac:PostalAddress>');
    xml.push('            <cac:Country>');
    xml.push(`                <cbc:IdentificationCode>${data.countryCode}</cbc:IdentificationCode>`);
    xml.push('            </cac:Country>');
    xml.push('        </cac:PostalAddress>');
    xml.push('        <cac:PartyTaxScheme>');
    xml.push(`            <cbc:CompanyID>${escapeXml(data.tin)}</cbc:CompanyID>`);
    xml.push('            <cac:TaxScheme>');
    xml.push('                <cbc:ID>VAT</cbc:ID>');
    xml.push('            </cac:TaxScheme>');
    xml.push('        </cac:PartyTaxScheme>');
    xml.push('        <cac:PartyLegalEntity>');
    xml.push(`            <cbc:RegistrationName>${escapeXml(data.name)}</cbc:RegistrationName>`);
    xml.push('        </cac:PartyLegalEntity>');
    xml.push('    </cac:Party>');
    xml.push('</cac:AccountingSupplierParty>');
    return normalizeXml(xml.join('\n'));
  }

  validateSection(): void {
    if (!this.validationsEnabled) return;
    if (!this.tin) throw new Error('Seller TIN is required');
    if (!this.name) throw new Error('Seller name is required');
    if (!/^\d{6,}$/.test(this.tin)) throw new Error('Invalid TIN format. Must be more than 6 digits');
    if (this.name.trim().length === 0) throw new Error('Seller name cannot be empty');
  }
}
