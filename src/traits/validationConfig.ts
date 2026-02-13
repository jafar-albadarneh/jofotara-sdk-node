export class ValidationConfig {
  protected validationsEnabled = true;

  setValidationsEnabled(enabled: boolean): this {
    this.validationsEnabled = enabled;
    return this;
  }

  isValidationsEnabled(): boolean {
    return this.validationsEnabled;
  }
}
