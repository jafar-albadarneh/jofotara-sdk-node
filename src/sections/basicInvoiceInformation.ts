import { ValidationConfig } from '../traits/validationConfig.js';
import { escapeXml, normalizeXml } from '../traits/xmlHelper.js';

export class BasicInvoiceInformation extends ValidationConfig {
  static INVOICE_TYPES = {
    income: { cash: '011', receivable: '021' },
    general_sales: { cash: '012', receivable: '022' },
    special_sales: { cash: '013', receivable: '023' }
  } as const;

  private invoiceId?: string;
  private uuid?: string;
  private issueDate?: Date;
  private paymentMethod?: string;
  private invoiceType?: keyof typeof BasicInvoiceInformation.INVOICE_TYPES;
  private note?: string | null;
  private currency = 'JOD';
  private invoiceCounter = 1;
  private isCreditInvoiceFlag = false;
  private originalInvoiceId?: string;
  private originalInvoiceUuid?: string;
  private originalFullAmount?: number;

  setInvoiceId(id: string): this { this.invoiceId = id; return this; }
  setUuid(uuid: string): this { this.uuid = uuid; return this; }

  setIssueDate(date: string | Date): this {
    if (typeof date === 'string') {
      const parts = date.split('-');
      if (this.validationsEnabled && parts.length !== 3) throw new Error('Date must be in the format dd-mm-yyyy');
      const [dd, mm, yyyy] = parts.map(Number);
      if (this.validationsEnabled && (!dd || !mm || !yyyy)) throw new Error('Date must be in the format dd-mm-yyyy');
      this.issueDate = new Date(Date.UTC(yyyy, mm - 1, dd));
    } else {
      this.issueDate = date;
    }
    return this;
  }

  setInvoiceType(type: keyof typeof BasicInvoiceInformation.INVOICE_TYPES): this {
    if (this.validationsEnabled && !(type in BasicInvoiceInformation.INVOICE_TYPES)) {
      throw new Error("Invoice type must be one of: 'income', 'general_sales', 'special_sales'");
    }
    this.invoiceType = type;
    return this;
  }

  getPaymentMethod(): string | undefined { return this.paymentMethod; }

  setPaymentMethod(method: string): this {
    if (!this.invoiceType) throw new Error('Invoice type must be set before setting payment method. Use setInvoiceType() first.');
    const validMethods = ['011','021','012','022','013','023'];
    if (!validMethods.includes(method)) throw new Error('Payment method must be one of: 011, 021 (Income), 012, 022 (General Sales), 013, 023 (Special Sales)');
    const validForType = Object.values(BasicInvoiceInformation.INVOICE_TYPES[this.invoiceType]);
    if (!validForType.includes(method as any)) throw new Error(`Payment method '${method}' is not valid for invoice type '${this.invoiceType}'`);
    this.paymentMethod = method;
    return this;
  }

  cash(): this {
    if (!this.invoiceType) throw new Error('Invoice type must be set before setting payment method. Use setInvoiceType() first.');
    this.paymentMethod = BasicInvoiceInformation.INVOICE_TYPES[this.invoiceType].cash;
    return this;
  }

  receivable(): this {
    if (!this.invoiceType) throw new Error('Invoice type must be set before setting payment method. Use setInvoiceType() first.');
    this.paymentMethod = BasicInvoiceInformation.INVOICE_TYPES[this.invoiceType].receivable;
    return this;
  }

  setNote(note: string | null): this { this.note = note; return this; }

  setInvoiceCounter(counter: number): this {
    if (counter < 1) throw new Error('Invoice counter must be greater than 0');
    this.invoiceCounter = counter; return this;
  }

  asCreditInvoice(originalInvoiceId: string, originalInvoiceUuid: string, originalFullAmount: number): this {
    this.isCreditInvoiceFlag = true;
    this.originalInvoiceId = originalInvoiceId;
    this.originalInvoiceUuid = originalInvoiceUuid;
    this.originalFullAmount = originalFullAmount;
    return this;
  }

  isCreditInvoice(): boolean { return this.isCreditInvoiceFlag; }

  toXml(): string {
    if (this.validationsEnabled) {
      if (!this.invoiceId) throw new Error('Invoice ID is required');
      if (!this.uuid) throw new Error('UUID is required');
      if (!this.issueDate) throw new Error('Issue date is required');
    }
    const xml: string[] = [];
    xml.push(`<cbc:ID>${escapeXml(this.invoiceId ?? '')}</cbc:ID>`);
    xml.push(`<cbc:UUID>${escapeXml(this.uuid ?? '')}</cbc:UUID>`);
    const date = this.issueDate ?? new Date();
    const yyyy = date.getUTCFullYear();
    const mm = String(date.getUTCMonth()+1).padStart(2,'0');
    const dd = String(date.getUTCDate()).padStart(2,'0');
    xml.push(`<cbc:IssueDate>${yyyy}-${mm}-${dd}</cbc:IssueDate>`);

    if (this.validationsEnabled && !this.paymentMethod) {
      throw new Error('Payment method is required. Use cash(), receivable(), or setPaymentMethod() to set it.');
    }
    xml.push(`<cbc:InvoiceTypeCode name="${escapeXml(this.paymentMethod ?? '')}">${this.isCreditInvoiceFlag ? '381' : '388'}</cbc:InvoiceTypeCode>`);

    if (this.note != null) xml.push(`<cbc:Note>${escapeXml(this.note)}</cbc:Note>`);

    xml.push(`<cbc:DocumentCurrencyCode>${escapeXml(this.currency)}</cbc:DocumentCurrencyCode>`);
    xml.push(`<cbc:TaxCurrencyCode>${escapeXml(this.currency)}</cbc:TaxCurrencyCode>`);

    if (this.isCreditInvoiceFlag) {
      xml.push('<cac:BillingReference>');
      xml.push('    <cac:InvoiceDocumentReference>');
      xml.push(`        <cbc:ID>${escapeXml(this.originalInvoiceId ?? '')}</cbc:ID>`);
      xml.push(`        <cbc:UUID>${escapeXml(this.originalInvoiceUuid ?? '')}</cbc:UUID>`);
      xml.push(`        <cbc:DocumentDescription>${(this.originalFullAmount ?? 0).toFixed(2)}</cbc:DocumentDescription>`);
      xml.push('    </cac:InvoiceDocumentReference>');
      xml.push('</cac:BillingReference>');
    }

    xml.push('<cac:AdditionalDocumentReference>');
    xml.push('    <cbc:ID>ICV</cbc:ID>');
    xml.push(`    <cbc:UUID>${escapeXml(String(this.invoiceCounter))}</cbc:UUID>`);
    xml.push('</cac:AdditionalDocumentReference>');

    return xml.join('\n');
  }

  toArray(): Record<string, any> {
    const data: Record<string, any> = {
      invoiceId: this.invoiceId ?? null,
      uuid: this.uuid ?? null,
      issueDate: this.issueDate ? `${String(this.issueDate.getUTCDate()).padStart(2,'0')}-${String(this.issueDate.getUTCMonth()+1).padStart(2,'0')}-${this.issueDate.getUTCFullYear()}` : null,
      invoiceType: this.invoiceType ?? null,
      paymentMethod: this.paymentMethod ?? null,
      note: this.note ?? null,
      currency: this.currency,
      invoiceCounter: this.invoiceCounter,
      isCreditInvoice: this.isCreditInvoiceFlag
    };
    if (this.isCreditInvoiceFlag) {
      data.originalInvoiceId = this.originalInvoiceId;
      data.originalInvoiceUuid = this.originalInvoiceUuid;
      data.originalFullAmount = this.originalFullAmount;
    }
    return data;
  }

  validateSection(): void {
    if (!this.validationsEnabled) return;
    if (!this.invoiceId) throw new Error('Invoice ID is required');
    if (!this.uuid) throw new Error('UUID is required');
    if (!this.issueDate) throw new Error('Issue date is required');
    if (!this.invoiceType) throw new Error('Invoice type is required. Use setInvoiceType() to set it.');
    if (this.isCreditInvoiceFlag) {
      if (!this.originalInvoiceId) throw new Error('Original invoice ID is required for credit invoices');
      if (!this.originalInvoiceUuid) throw new Error('Original invoice UUID is required for credit invoices');
      if (this.originalFullAmount == null || this.originalFullAmount <= 0) throw new Error('Original invoice amount must be greater than zero');
    }
    if (!this.paymentMethod) throw new Error('Payment method is required. Use cash(), receivable(), or setPaymentMethod() to set it.');
    if (this.invoiceId.trim().length === 0) throw new Error('Invoice ID cannot be empty');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(this.uuid)) {
      throw new Error('Invalid UUID format. Must be in format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx');
    }
  }
}
