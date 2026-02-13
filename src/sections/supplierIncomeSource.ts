import { ValidationConfig } from '../traits/validationConfig.js';
import { escapeXml, normalizeXml } from '../traits/xmlHelper.js';

export class SupplierIncomeSource extends ValidationConfig {
  constructor(private sequenceId: string) { super(); }

  setSequenceId(id: string): this { this.sequenceId = id; return this; }

  toXml(): string {
    if (this.sequenceId == null) throw new Error('Sequence of income source is required');
    const xml: string[] = [];
    xml.push('<cac:SellerSupplierParty>');
    xml.push('    <cac:Party>');
    xml.push('        <cac:PartyIdentification>');
    xml.push(`            <cbc:ID>${escapeXml(this.sequenceId)}</cbc:ID>`);
    xml.push('        </cac:PartyIdentification>');
    xml.push('    </cac:Party>');
    xml.push('</cac:SellerSupplierParty>');
    return normalizeXml(xml.join('\n'));
  }

  toArray(): { sequenceId: string } { return { sequenceId: this.sequenceId }; }

  validateSection(): void {
    if (!this.validationsEnabled) return;
    if (this.sequenceId == null) throw new Error('Supplier income source sequence ID is required');
    if (this.sequenceId.trim().length === 0) throw new Error('Supplier income source sequence ID cannot be empty');
    if (!/^\d+$/.test(this.sequenceId)) throw new Error('Invalid supplier income source sequence ID format');
  }
}
