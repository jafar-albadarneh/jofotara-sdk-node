import { ValidationConfig } from '../traits/validationConfig.js';
import { InvoiceLineItem } from './invoiceLineItem.js';

export class InvoiceItems extends ValidationConfig {
  private items: Record<string, InvoiceLineItem> = {};

  override setValidationsEnabled(enabled: boolean): this {
    this.validationsEnabled = enabled;
    Object.values(this.items).forEach(item => item.setValidationsEnabled(enabled));
    return this;
  }

  addItem(id: string): InvoiceLineItem {
    if (this.validationsEnabled && this.items[id]) throw new Error(`Item with ID ${id} already exists`);
    const item = new InvoiceLineItem(id);
    item.setValidationsEnabled(this.validationsEnabled);
    this.items[id] = item;
    return item;
  }

  getItems(): Record<string, InvoiceLineItem> { return this.items; }

  toXml(): string {
    if (this.validationsEnabled && Object.keys(this.items).length === 0) {
      throw new Error('At least one invoice item is required');
    }
    return Object.values(this.items).map(i => i.toXml()).join('\n');
  }

  validateSection(): void {
    if (!this.validationsEnabled) return;
    if (Object.keys(this.items).length === 0) throw new Error('At least one invoice item is required');
    Object.values(this.items).forEach(i => i.validateSection());
  }

  toArray(): Record<string, any> {
    const result: Record<string, any> = {};
    for (const [id, item] of Object.entries(this.items)) result[id] = item.toArray();
    return result;
  }
}
