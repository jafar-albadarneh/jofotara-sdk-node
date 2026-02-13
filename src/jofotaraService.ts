import fetch from 'node-fetch';
import { BasicInvoiceInformation } from './sections/basicInvoiceInformation.js';
import { SellerInformation } from './sections/sellerInformation.js';
import { CustomerInformation } from './sections/customerInformation.js';
import { SupplierIncomeSource } from './sections/supplierIncomeSource.js';
import { InvoiceItems } from './sections/invoiceItems.js';
import { InvoiceTotals } from './sections/invoiceTotals.js';
import { ReasonForReturn } from './sections/reasonForReturn.js';
import { JoFotaraResponse } from './response/jofotaraResponse.js';

export class JoFotaraService {
  private static API_URL = 'https://backend.jofotara.gov.jo/core/invoices/';

  private basicInfo: BasicInvoiceInformation;
  private sellerInfo: SellerInformation | null = null;
  private customerInfo: CustomerInformation | null = null;
  private supplierIncomeSourceSection: SupplierIncomeSource | null = null;
  private items: InvoiceItems | null = null;
  private invoiceTotals: InvoiceTotals | null = null;
  private reasonForReturn: ReasonForReturn | null = null;

  constructor(private clientId: string, private clientSecret: string, private validationsEnabled = true) {
    if (!clientId || !clientSecret) throw new Error('JoFotara client ID and secret are required');
    this.basicInfo = new BasicInvoiceInformation();
    this.basicInfo.setValidationsEnabled(this.validationsEnabled);
  }

  basicInformation(): BasicInvoiceInformation { return this.basicInfo; }

  sellerInformation(): SellerInformation {
    if (!this.sellerInfo) {
      this.sellerInfo = new SellerInformation();
      this.sellerInfo.setValidationsEnabled(this.validationsEnabled);
    }
    return this.sellerInfo;
  }

  customerInformation(): CustomerInformation {
    if (!this.customerInfo) {
      this.customerInfo = new CustomerInformation();
      this.customerInfo.setId('', 'NIN');
      this.customerInfo.setValidationsEnabled(this.validationsEnabled);
    }
    return this.customerInfo;
  }

  supplierIncomeSource(sequence: string): SupplierIncomeSource {
    if (!this.supplierIncomeSourceSection) {
      this.supplierIncomeSourceSection = new SupplierIncomeSource(sequence);
      this.supplierIncomeSourceSection.setValidationsEnabled(this.validationsEnabled);
    }
    return this.supplierIncomeSourceSection;
  }

  itemsSection(): InvoiceItems {
    if (!this.items) {
      this.items = new InvoiceItems();
      this.items.setValidationsEnabled(this.validationsEnabled);
    }
    return this.items;
  }

  setReasonForReturn(reason: string): this {
    if (!this.reasonForReturn) {
      this.reasonForReturn = new ReasonForReturn();
      this.reasonForReturn.setValidationsEnabled(this.validationsEnabled);
    }
    this.reasonForReturn.setReason(reason);
    return this;
  }

  invoiceTotalsSection(): InvoiceTotals {
    if (!this.invoiceTotals) {
      this.invoiceTotals = new InvoiceTotals();
      this.invoiceTotals.setValidationsEnabled(this.validationsEnabled);
      if (this.items && Object.keys(this.items.getItems()).length > 0) {
        let amountBeforeDiscount = 0.0;
        let totalTaxAmount = 0.0;
        let discountTotalAmount = 0.0;
        for (const item of Object.values(this.items.getItems())) {
          amountBeforeDiscount += item.getAmountBeforeDiscount();
          totalTaxAmount += item.getTaxAmount();
          discountTotalAmount += item.getDiscount();
        }
        const taxInclusiveAmount = amountBeforeDiscount - discountTotalAmount + totalTaxAmount;
        const payableAmount = taxInclusiveAmount;
        this.invoiceTotals
          .setTaxExclusiveAmount(amountBeforeDiscount)
          .setDiscountTotalAmount(discountTotalAmount)
          .setTaxInclusiveAmount(taxInclusiveAmount)
          .setTaxTotalAmount(totalTaxAmount)
          .setPayableAmount(payableAmount);
      }
    }
    return this.invoiceTotals;
  }

  private validateSections(): void {
    if (this.basicInfo.isCreditInvoice()) {
      if (!this.reasonForReturn) throw new Error('Credit invoices require a reason for return');
    }
    if (!this.sellerInfo) throw new Error('Seller information is required');

    if (!this.customerInfo) {
      this.customerInfo = new CustomerInformation();
      this.customerInfo.setValidationsEnabled(this.validationsEnabled);
      this.customerInfo.setupAnonymousCustomer();
    }

    if (!this.supplierIncomeSourceSection) throw new Error('Supplier income source is required');
    if (!this.items) throw new Error('At least one invoice item is required');
    if (!this.invoiceTotals) throw new Error('Invoice totals are required');

    if (!this.validationsEnabled) return;

    this.basicInfo.validateSection();
    if (this.basicInfo.isCreditInvoice() && this.reasonForReturn) this.reasonForReturn.validateSection();
    this.sellerInfo.validateSection();
    if (this.customerInfo) this.customerInfo.validateSection();
    this.supplierIncomeSourceSection.validateSection();
    this.items.validateSection();
    this.invoiceTotals.validateSection();

    // Customer name requirement for receivable or over 10000 JOD
    if (this.customerInfo) {
      const paymentMethod = this.basicInfo.getPaymentMethod();
      const isReceivable = ['021','022','023'].includes(paymentMethod ?? '');
      const payableAmount = this.invoiceTotals.getPayableAmount();
      const isOverThreshold = payableAmount > 10000;
      if ((isReceivable || isOverThreshold) && !this.customerInfo.getName()) {
        throw new Error('Customer name is required for receivable invoices or invoices over 10000 JOD');
      }
    }

    // Totals match items
    if (this.items && this.invoiceTotals) {
      const items = Object.values(this.items.getItems());
      if (items.length > 0) {
        const calc = new InvoiceTotals();
        let amountBeforeDiscount = 0.0;
        let taxTotalAmount = 0.0;
        let discountTotalAmount = 0.0;
        for (const item of items) {
          amountBeforeDiscount += item.getAmountBeforeDiscount();
          taxTotalAmount += item.getTaxAmount();
          discountTotalAmount += item.getDiscount();
        }
        const taxInclusiveAmount = amountBeforeDiscount - discountTotalAmount + taxTotalAmount;
        const payableAmount = taxInclusiveAmount;
        calc
          .setTaxExclusiveAmount(amountBeforeDiscount)
          .setDiscountTotalAmount(discountTotalAmount)
          .setTaxTotalAmount(taxTotalAmount)
          .setTaxInclusiveAmount(taxInclusiveAmount)
          .setPayableAmount(payableAmount);
        const provided = this.invoiceTotals.toArray();
        const expected = calc.toArray();
        if (JSON.stringify(provided) !== JSON.stringify(expected)) {
          throw new Error('Invoice totals do not match calculated values from line items');
        }
      }
    }
  }

  generateXml(): string {
    this.validateSections();
    const xml: string[] = [];
    xml.push('<?xml version="1.0" encoding="UTF-8"?>');
    xml.push('<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2">');
    xml.push('<cbc:UBLVersionID>2.1</cbc:UBLVersionID>');
    xml.push(this.basicInfo.toXml());
    if (this.sellerInfo) xml.push(this.sellerInfo.toXml());
    if (this.customerInfo) xml.push(this.customerInfo.toXml());
    if (this.supplierIncomeSourceSection) xml.push(this.supplierIncomeSourceSection.toXml());
    if (this.basicInfo.isCreditInvoice() && this.reasonForReturn) xml.push(this.reasonForReturn.toXml());
    xml.push(this.invoiceTotals!.toXml());
    if (this.items) xml.push(this.items.toXml());
    xml.push('</Invoice>');
    return xml.join('\n');
  }

  encodeInvoice(): string {
    const xml = this.generateXml();
    return Buffer.from(xml, 'utf-8').toString('base64');
  }

  async send(): Promise<JoFotaraResponse> {
    const encodedInvoice = this.encodeInvoice();
    const res = await fetch(JoFotaraService.API_URL, {
      method: 'POST',
      headers: {
        'Client-Id': this.clientId,
        'Secret-Key': this.clientSecret,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ invoice: encodedInvoice })
    });

    let rawText = '';
    try { rawText = await res.text(); } catch { rawText = ''; }
    let parsed: any = {};
    if (rawText) {
      try { parsed = JSON.parse(rawText); }
      catch { parsed = { error: `Invalid JSON response from API: ${rawText}` }; }
    } else {
      parsed = { error: 'Empty response from API', raw_response: rawText };
    }

    if (res.status === 403) {
      return new JoFotaraResponse({ error: 'Authentication failed. Please check your client ID and secret.', code: 'AUTH_ERROR' }, res.status);
    }

    return new JoFotaraResponse(parsed, res.status);
  }
}
