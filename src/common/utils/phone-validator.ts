export class PhoneValidator {
  private static readonly PHONE_REGEX = /^\+[1-9]\d{1,14}$/

  static isValid(phoneNumber: string): boolean {
    return this.PHONE_REGEX.test(phoneNumber)
  }

  static format(phoneNumber: string): string {
    // Remove all non-digit characters except +
    let cleaned = phoneNumber.replace(/[^\d+]/g, "")

    // Add + if not present
    if (!cleaned.startsWith("+")) {
      cleaned = "+" + cleaned
    }

    return cleaned
  }

  static validate(phoneNumber: string): { isValid: boolean; formatted?: string; error?: string } {
    if (!phoneNumber) {
      return { isValid: false, error: "Phone number is required" }
    }

    const formatted = this.format(phoneNumber)

    if (!this.isValid(formatted)) {
      return { isValid: false, error: "Invalid phone number format. Use international format (+1234567890)" }
    }

    return { isValid: true, formatted }
  }
}
