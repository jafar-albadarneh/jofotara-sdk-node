import { ValidationConfig } from '../traits/validationConfig.js';
import { escapeXml } from '../traits/xmlHelper.js';

export class ReasonForReturn extends ValidationConfig {
  private reason: string | null = null;

  setReason(reason: string): this { this.reason = reason; return this; }

  toXml(): string {
    this.validateSection();
    return `<cac:PaymentMeans><cbc:PaymentMeansCode listID="UN/ECE 4461">10</cbc:PaymentMeansCode><cbc:InstructionNote>${escapeXml(this.reason)}</cbc:InstructionNote></cac:PaymentMeans>`;
  }

  toArray(): { reason: string | null } { return { reason: this.reason }; }

  validateSection(): void {
    if (!this.validationsEnabled) return;
    if (this.reason === null) throw new Error('Return reason is required');
  }
}
