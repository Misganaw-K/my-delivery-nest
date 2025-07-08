export class PhoneValidator {
  // EthioTelecom: +2519XXXXXXXX, Safaricom Ethiopia: +2517XXXXXXXX
  private static readonly ETHIOTELECOM_REGEX = /^\+2519\d{8}$/;
  private static readonly SAFARICOM_ETH_REGEX = /^\+2517\d{8}$/;

  static isValid(phoneNumber: string): boolean {
    return this.ETHIOTELECOM_REGEX.test(phoneNumber) || this.SAFARICOM_ETH_REGEX.test(phoneNumber);
  }

  static format(phoneNumber: string): string {
    // Remove all non-digit characters except +
    let cleaned = phoneNumber.replace(/[^\d+]/g, "");

    // Add + if not present
    if (!cleaned.startsWith("+")) {
      cleaned = "+" + cleaned;
    }

    return cleaned;
  }

  static validate(phoneNumber: string): { isValid: boolean; formatted?: string; error?: string } {
    if (!phoneNumber) {
      return { isValid: false, error: "Phone number is required" };
    }

    const formatted = this.format(phoneNumber);

    if (!this.isValid(formatted)) {
      return {
        isValid: false,
        error: "Only EthioTelecom (+2519XXXXXXXX) and Safaricom Ethiopia (+2517XXXXXXXX) phone numbers are allowed."
      };
    }

    return { isValid: true, formatted };
  }
}
