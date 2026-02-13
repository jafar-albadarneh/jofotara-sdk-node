export class JoFotaraResponse {
  private rawResponse: Record<string, any>;
  private success: boolean;
  private statusCode: number;

  constructor(response: Record<string, any>, statusCode = 200) {
    this.rawResponse = response;
    this.statusCode = statusCode;

    if (statusCode !== 200) {
      this.success = false;
      return;
    }

    if (response.validationResults) {
      this.success = response.validationResults.status === 'PASS' &&
        (response.invoiceStatus === 'SUBMITTED' || response.invoiceStatus === 'ALREADY_SUBMITTED');
    } else if (response.EINV_RESULTS) {
      this.success = response.EINV_RESULTS.status !== 'ERROR' &&
        (response.EINV_STATUS === 'SUBMITTED' || response.EINV_STATUS === 'ALREADY_SUBMITTED');
    } else {
      this.success = false;
    }
  }

  isSuccess(): boolean { return this.success; }
  getRawResponse(): Record<string, any> { return this.rawResponse; }

  getInvoiceStatus(): string | null {
    return this.rawResponse.invoiceStatus ?? this.rawResponse.EINV_STATUS ?? null;
  }

  getSubmittedInvoice(): string | null {
    return this.rawResponse.submittedInvoice ?? this.rawResponse.EINV_SINGED_INVOICE ?? null;
  }

  getInvoiceAsXml(): string | null {
    const base64 = this.getSubmittedInvoice();
    if (!base64) return null;
    try {
      const decoded = Buffer.from(base64, 'base64').toString('utf-8');
      return decoded || null;
    } catch {
      return null;
    }
  }

  getQrCode(): string | null {
    return this.rawResponse.qrCode ?? this.rawResponse.EINV_QR ?? null;
  }

  getInvoiceNumber(): string | null {
    return this.rawResponse.invoiceNumber ?? this.rawResponse.EINV_NUM ?? null;
  }

  getInvoiceUuid(): string | null {
    return this.rawResponse.invoiceUUID ?? this.rawResponse.EINV_INV_UUID ?? null;
  }

  getStatusCode(): number { return this.statusCode; }

  getErrors(): Array<Record<string, any>> {
    if (this.statusCode === 403) {
      return [{
        code: this.rawResponse.code ?? 'AUTH_ERROR',
        message: this.rawResponse.error ?? 'Authentication failed. Please check your client ID and secret.',
        category: 'Authentication'
      }];
    }
    if (this.rawResponse.validationResults?.errorMessages) return this.rawResponse.validationResults.errorMessages;
    if (this.rawResponse.EINV_RESULTS?.ERRORS) return this.rawResponse.EINV_RESULTS.ERRORS;

    if ((this.statusCode === 400 || this.rawResponse.error) && Object.keys(this.rawResponse).length > 0) {
      if (this.rawResponse.error || this.rawResponse.errors) {
        const error = this.rawResponse.errors ?? [{
          code: this.rawResponse.code ?? 'API_ERROR',
          message: this.rawResponse.error ?? JSON.stringify(this.rawResponse),
          category: 'API Validation'
        }];
        return Array.isArray(error) ? error : [error];
      }
      if (!this.rawResponse.validationResults && !this.rawResponse.EINV_RESULTS) {
        return [{ code: 'API_ERROR', message: JSON.stringify(this.rawResponse), category: 'API Validation' }];
      }
    }
    return [];
  }

  getWarnings(): any[] {
    return this.rawResponse.validationResults?.warningMessages ?? this.rawResponse.EINV_RESULTS?.WARNINGS ?? [];
  }

  getInfoMessages(): any[] {
    return this.rawResponse.validationResults?.infoMessages ?? this.rawResponse.EINV_RESULTS?.INFO ?? [];
  }

  getValidationStatus(): string | null {
    return this.rawResponse.validationResults?.status ?? this.rawResponse.EINV_RESULTS?.status ?? null;
  }

  hasErrors(): boolean { return this.getErrors().length > 0; }
  hasWarnings(): boolean { return this.getWarnings().length > 0; }

  getErrorSummary(): string | null {
    const errors = this.getErrors();
    if (!errors.length) return null;
    return errors.map(err => {
      const code = err.code ?? err.EINV_CODE ?? 'UNKNOWN';
      const message = err.message ?? err.EINV_MESSAGE ?? 'Unknown error';
      const category = err.category ?? err.EINV_CATEGORY ?? 'Unknown category';
      return `[${code}] ${category}: ${message}`;
    }).join('\n');
  }
}
