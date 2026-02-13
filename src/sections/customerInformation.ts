import { ValidationConfig } from '../traits/validationConfig.js';
import { escapeXml, normalizeXml } from '../traits/xmlHelper.js';

export class CustomerInformation extends ValidationConfig {
  private static VALID_CITY_CODES = [
    'JO-BA','JO-MN','JO-MD','JO-MA','JO-KA','JO-JA','JO-IR','JO-AZ','JO-AT','JO-AQ','JO-AM','JO-AJ'
  ];

  private id: string | null = null;
  private idType: string | null = null;
  private postalCode: string | null = null;
  private cityCode: string | null = null;
  private name: string | null = null;
  private phone: string | null = null;
  private tin: string | null = null;

  setId(id: string, type: 'NIN'|'PN'|'TIN'): this {
    const valid = ['NIN','PN','TIN'];
    if (this.validationsEnabled && !valid.includes(type)) throw new Error('ID type must be one of: NIN, PN, TIN');
    this.id = id; this.idType = type; return this;
  }

  setPostalCode(code: string): this { this.postalCode = code; return this; }
  setCityCode(code: string): this {
    if (!CustomerInformation.VALID_CITY_CODES.includes(code)) throw new Error('City code must be one of: ' + CustomerInformation.VALID_CITY_CODES.join(', '));
    this.cityCode = code; return this;
  }

  getName(): string | null { return this.name; }
  setName(name: string): this { this.name = name; return this; }
  setPhone(phone: string): this { this.phone = phone; return this; }
  setTin(tin: string): this { this.tin = tin; return this; }

  setupAnonymousCustomer(): this { this.idType = 'NIN'; this.id = ''; return this; }

  toXml(): string {
    const xml: string[] = [];
    xml.push('<cac:AccountingCustomerParty>');
    xml.push('    <cac:Party>');
    xml.push('        <cac:PartyIdentification>');
    xml.push(`            <cbc:ID schemeID="${escapeXml(this.idType ?? 'NIN')}">${escapeXml(this.id ?? '')}</cbc:ID>`);
    xml.push('        </cac:PartyIdentification>');

    if (this.postalCode !== null || this.cityCode !== null) {
      xml.push('        <cac:PostalAddress>');
      if (this.postalCode !== null) xml.push(`            <cbc:PostalZone>${escapeXml(this.postalCode)}</cbc:PostalZone>`);
      if (this.cityCode !== null) xml.push(`            <cbc:CountrySubentityCode>${escapeXml(this.cityCode)}</cbc:CountrySubentityCode>`);
      xml.push('            <cac:Country>');
      xml.push('                <cbc:IdentificationCode>JO</cbc:IdentificationCode>');
      xml.push('            </cac:Country>');
      xml.push('        </cac:PostalAddress>');
    }

    if (this.tin !== null) {
      xml.push('        <cac:PartyTaxScheme>');
      xml.push(`            <cbc:CompanyID>${escapeXml(this.tin)}</cbc:CompanyID>`);
      xml.push('            <cac:TaxScheme>');
      xml.push('                <cbc:ID>VAT</cbc:ID>');
      xml.push('            </cac:TaxScheme>');
      xml.push('        </cac:PartyTaxScheme>');
    }

    if (this.name !== null) {
      xml.push('        <cac:PartyLegalEntity>');
      xml.push(`            <cbc:RegistrationName>${escapeXml(this.name)}</cbc:RegistrationName>`);
      xml.push('        </cac:PartyLegalEntity>');
    }

    xml.push('    </cac:Party>');

    if (this.phone !== null) {
      xml.push('    <cac:AccountingContact>');
      xml.push(`        <cbc:Telephone>${escapeXml(this.phone)}</cbc:Telephone>`);
      xml.push('    </cac:AccountingContact>');
    }

    xml.push('</cac:AccountingCustomerParty>');
    return normalizeXml(xml.join('\n'));
  }

  toArray(): Record<string, any> {
    return {
      id: this.id,
      idType: this.idType,
      postalCode: this.postalCode,
      cityCode: this.cityCode,
      name: this.name,
      phone: this.phone,
      tin: this.tin
    };
  }

  validateSection(): void {
    if (!this.validationsEnabled) return;
    if (this.id === null || this.idType === null) throw new Error('Customer ID and ID type are required');
  }
}
