export interface ValidatableSection {
  validateSection(): void;
  setValidationsEnabled(enabled: boolean): this;
  isValidationsEnabled(): boolean;
}
