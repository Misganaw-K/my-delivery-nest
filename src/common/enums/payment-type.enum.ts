export enum PaymentType {
  CASH_ON_DELIVERY = 'CASH_ON_DELIVERY',     // Cash payment upon delivery
  CBE_BIRR = 'CBE_BIRR',                     // Commercial Bank of Ethiopia Birr
  TELEBIRR = 'TELEBIRR',                     // Ethio Telecom Telebirr
  BANK_TRANSFER = 'BANK_TRANSFER',           // Bank transfer
  CREDIT_CARD = 'CREDIT_CARD',               // Credit card payment
  DEBIT_CARD = 'DEBIT_CARD',                 // Debit card payment
  DIGITAL_WALLET = 'DIGITAL_WALLET',         // Digital wallet (other than Telebirr)
  BANK_DEPOSIT = 'BANK_DEPOSIT',             // Direct bank deposit
  MOBILE_MONEY = 'MOBILE_MONEY',             // Other mobile money services
  PREPAID = 'PREPAID',                       // Prepaid payment
  INVOICE = 'INVOICE',                       // Invoice payment (for business customers)
  LOYALTY_POINTS = 'LOYALTY_POINTS',         // Payment using loyalty points
  PROMO_CODE = 'PROMO_CODE',                 // Payment using promotional codes
  CORPORATE_ACCOUNT = 'CORPORATE_ACCOUNT',   // Corporate account billing
} 