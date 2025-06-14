# Payment Type Integration Documentation

## Overview

This document describes the payment type integration for the delivery order system. The system now supports multiple payment methods including Ethiopian-specific payment options like CBE Birr, Telebirr, and other international payment methods.

## Payment Types Supported

### Ethiopian Payment Methods
- **CASH_ON_DELIVERY**: Cash payment upon delivery
- **CBE_BIRR**: Commercial Bank of Ethiopia Birr
- **TELEBIRR**: Ethio Telecom Telebirr mobile money
- **BANK_DEPOSIT**: Direct bank deposit

### International Payment Methods
- **BANK_TRANSFER**: Bank transfer
- **CREDIT_CARD**: Credit card payment
- **DEBIT_CARD**: Debit card payment
- **DIGITAL_WALLET**: Digital wallet (other than Telebirr)

### Other Payment Methods
- **MOBILE_MONEY**: Other mobile money services
- **PREPAID**: Prepaid payment
- **INVOICE**: Invoice payment (for business customers)
- **LOYALTY_POINTS**: Payment using loyalty points
- **PROMO_CODE**: Payment using promotional codes
- **CORPORATE_ACCOUNT**: Corporate account billing

## Database Schema Changes

### New Fields Added to Orders Table
```sql
-- Payment type enum
CREATE TYPE "public"."payment_type_enum" AS ENUM (
    'CASH_ON_DELIVERY',
    'CBE_BIRR',
    'TELEBIRR',
    'BANK_TRANSFER',
    'CREDIT_CARD',
    'DEBIT_CARD',
    'DIGITAL_WALLET',
    'BANK_DEPOSIT',
    'MOBILE_MONEY',
    'PREPAID',
    'INVOICE',
    'LOYALTY_POINTS',
    'PROMO_CODE',
    'CORPORATE_ACCOUNT'
);

-- New columns
ALTER TABLE "orders" ADD COLUMN "paymentType" "public"."payment_type_enum" NOT NULL DEFAULT 'CASH_ON_DELIVERY';
ALTER TABLE "orders" ADD COLUMN "paymentReference" VARCHAR;
ALTER TABLE "orders" ADD COLUMN "transactionId" VARCHAR;
ALTER TABLE "orders" ADD COLUMN "paymentNotes" VARCHAR;
```

## API Endpoints

### 1. Create Order with Payment Type
**POST** `/orders/add`

```json
{
  "itemType": "PACKAGE",
  "tripType": "ONE_WAY",
  "paymentType": "TELEBIRR",
  "pickupAddress": "123 Main St, Addis Ababa",
  "pickupLatitude": 9.145,
  "pickupLongitude": 40.4897,
  "deliveryAddress": "456 Park Ave, Addis Ababa",
  "deliveryLatitude": 9.155,
  "deliveryLongitude": 40.4997,
  "deliveryType": "STANDARD",
  "packageDetails": "Small package",
  "description": "Fragile items"
}
```

### 2. Update Payment Type
**PUT** `/orders/:id/payment-type`

```json
{
  "paymentType": "CBE_BIRR",
  "paymentReference": "CBE123456789",
  "transactionId": "TXN987654321",
  "paymentNotes": "Payment made via CBE mobile app"
}
```

### 3. Get Orders by Payment Type
**GET** `/orders/payment-type/:paymentType`

Query Parameters:
- `status`: OrderStatus (optional)
- `deliveryType`: DeliveryType (optional)
- `tripType`: TripType (optional)
- `search`: string (optional)
- `page`: number (optional, default: 1)
- `limit`: number (optional, default: 10)

Example: `GET /orders/payment-type/TELEBIRR?status=PENDING&page=1&limit=20`

### 4. Get Payment Statistics
**GET** `/orders/statistics/payment`

Returns:
```json
{
  "paymentStats": [
    {
      "paymentType": "CASH_ON_DELIVERY",
      "count": 150,
      "totalAmount": 3750.00
    },
    {
      "paymentType": "TELEBIRR",
      "count": 89,
      "totalAmount": 2225.00
    }
  ],
  "totalOrders": 239,
  "totalAmount": 5975.00
}
```

### **1. Driver-Initiated Order (isOrderForOthers: false - Same Person)**
```json
POST /orders/driver-initiated/add
Authorization: Bearer {driver-jwt-token}
Content-Type: application/json

{
  "itemType": "PACKAGE",
  "tripType": "ONE_WAY",
  "paymentType": "CASH_ON_DELIVERY",
  "isOrderForOthers": false,
  "senderName": "John Doe",
  "senderPhone": "+251911234567",
  "senderEmail": "john.doe@email.com",
  "senderAddress": "Bole, Addis Ababa",
  "pickupAddress": "Bole, Addis Ababa",
  "deliveryAddress": "Kazanchis, Addis Ababa",
  "deliveryType": "STANDARD",
  "packageDetails": "Documents and small items",
  "description": "Regular delivery"
}
```

### **2. Driver-Initiated Order (isOrderForOthers: true - Different People)**
```json
POST /orders/driver-initiated/add
Authorization: Bearer {driver-jwt-token}
Content-Type: application/json

{
  "itemType": "PACKAGE",
  "tripType": "ROUND_TRIP",
  "paymentType": "TELEBIRR",
  "isOrderForOthers": true,
  "senderName": "Alice Brown",
  "senderPhone": "+251944567890",
  "senderEmail": "alice.brown@email.com",
  "senderAddress": "Meskel Square, Addis Ababa",
  "receiverName": "Bob Wilson",
  "receiverPhone": "+251955678901",
  "receiverEmail": "bob.wilson@email.com",
  "receiverAddress": "Piassa, Addis Ababa",
  "pickupAddress": "Meskel Square, Addis Ababa",
  "deliveryAddress": "Piassa, Addis Ababa",
  "deliveryType": "EXPRESS",
  "packageDetails": "Urgent package",
  "description": "Time-sensitive delivery"
}
```

### **3. Driver-Initiated Order (With Existing Customer ID)**
```json
POST /orders/driver-initiated/add
Authorization: Bearer {driver-jwt-token}
Content-Type: application/json

{
  "customerId": "existing-customer-uuid",
  "itemType": "PACKAGE",
  "tripType": "ONE_WAY",
  "paymentType": "CBE_BIRR",
  "isOrderForOthers": true,
  "senderName": "John Doe",
  "senderPhone": "+251911234567",
  "senderEmail": "john.doe@email.com",
  "senderAddress": "Bole, Addis Ababa",
  "receiverName": "Jane Smith",
  "receiverPhone": "+251922345678",
  "receiverEmail": "jane.smith@email.com",
  "receiverAddress": "Kazanchis, Addis Ababa",
  "pickupAddress": "Bole, Addis Ababa",
  "deliveryAddress": "Kazanchis, Addis Ababa",
  "deliveryType": "STANDARD",
  "packageDetails": "Documents",
  "description": "Regular delivery"
}
```

## Sample Order Data

### Common Order Fields

#### **Trip Types** (tripType)
```typescript
enum TripType {
  ONE_WAY = 'ONE_WAY',           // Single journey from pickup to delivery
  ROUND_TRIP = 'ROUND_TRIP',     // Return journey (pickup → delivery → pickup)
  MULTI_DESTINATION = 'MULTI_DESTINATION'  // Multiple delivery points
}
```

#### **Payment Types** (paymentType)
```typescript
enum PaymentType {
  // Ethiopian Payment Methods
  CASH_ON_DELIVERY = 'CASH_ON_DELIVERY',   // Cash payment upon delivery
  CBE_BIRR = 'CBE_BIRR',                   // Commercial Bank of Ethiopia Birr
  TELEBIRR = 'TELEBIRR',                   // Ethio Telecom Telebirr mobile money
  BANK_DEPOSIT = 'BANK_DEPOSIT',           // Direct bank deposit
  
  // International Payment Methods
  BANK_TRANSFER = 'BANK_TRANSFER',         // Bank transfer
  CREDIT_CARD = 'CREDIT_CARD',             // Credit card payment
  DEBIT_CARD = 'DEBIT_CARD',               // Debit card payment
  DIGITAL_WALLET = 'DIGITAL_WALLET',       // Digital wallet (other than Telebirr)
  
  // Other Payment Methods
  MOBILE_MONEY = 'MOBILE_MONEY',           // Other mobile money services
  PREPAID = 'PREPAID',                     // Prepaid payment
  INVOICE = 'INVOICE',                     // Invoice payment (for business customers)
  LOYALTY_POINTS = 'LOYALTY_POINTS',       // Payment using loyalty points
  PROMO_CODE = 'PROMO_CODE',               // Payment using promotional codes
  CORPORATE_ACCOUNT = 'CORPORATE_ACCOUNT'  // Corporate account billing
}
```

#### **Item Types** (itemType)
```typescript
enum ItemType {
  PACKAGE = 'PACKAGE',           // General package
  DOCUMENT = 'DOCUMENT',         // Documents, papers, letters
  FOOD = 'FOOD',                 // Food items, meals
  MEDICINE = 'MEDICINE',         // Medical supplies, prescriptions
  ELECTRONICS = 'ELECTRONICS',   // Electronic devices, gadgets
  CLOTHING = 'CLOTHING',         // Apparel, textiles
  GROCERIES = 'GROCERIES',       // Grocery items
  FLOWERS = 'FLOWERS',           // Flowers, bouquets
  FURNITURE = 'FURNITURE',       // Furniture items
  HEAVY_ITEMS = 'HEAVY_ITEMS',   // Heavy or bulky items
  FRAGILE = 'FRAGILE',           // Fragile items requiring special handling
  LIQUID = 'LIQUID',             // Liquid items
  PERISHABLE = 'PERISHABLE'      // Perishable items requiring refrigeration
}
```

#### **Delivery Types** (deliveryType)
```typescript
enum DeliveryType {
  STANDARD = 'STANDARD',         // Regular delivery (2-4 hours)
  EXPRESS = 'EXPRESS',           // Fast delivery (1-2 hours) - 50% premium
  SCHEDULED = 'SCHEDULED',       // Scheduled delivery at specific time
  SAME_DAY = 'SAME_DAY',         // Same day delivery
  NEXT_DAY = 'NEXT_DAY',         // Next day delivery
  ECONOMY = 'ECONOMY'            // Economy delivery (4-8 hours) - 20% discount
}
```

#### **Order Status** (status)
```typescript
enum OrderStatus {
  PENDING = 'PENDING',           // Order created, waiting for confirmation
  CONFIRMED = 'CONFIRMED',       // Order confirmed, available for drivers
  ACCEPTED = 'ACCEPTED',         // Driver accepted the order
  PICKED_UP = 'PICKED_UP',       // Driver picked up the package
  IN_TRANSIT = 'IN_TRANSIT',     // Package is being delivered
  DELIVERED = 'DELIVERED',       // Package delivered successfully
  CANCELLED = 'CANCELLED',       // Order cancelled
  FAILED = 'FAILED'              // Delivery failed
}
```

#### **Common Required Fields for All Orders**
```json
{
  "itemType": "PACKAGE",                    // Required: Type of item being delivered
  "tripType": "ONE_WAY",                    // Required: Type of trip
  "paymentType": "CASH_ON_DELIVERY",        // Required: Payment method
  "deliveryType": "STANDARD",               // Required: Delivery speed/type
  
  "pickupAddress": "Bole, Addis Ababa",     // Required: Pickup location
  "pickupLatitude": 8.9806,                 // Required: Pickup latitude
  "pickupLongitude": 38.7578,               // Required: Pickup longitude
  
  "deliveryAddress": "Kazanchis, Addis Ababa", // Required: Delivery location
  "deliveryLatitude": 9.0127,               // Required: Delivery latitude
  "deliveryLongitude": 38.7619,             // Required: Delivery longitude
  
  "packageDetails": "Documents and small package", // Required: Description of package
  "description": "Regular delivery"         // Optional: Additional notes
}
```

#### **Optional Fields**
```json
{
  "scheduledDateTime": "2024-01-15T14:00:00Z",  // For scheduled deliveries
  "promoCode": "SAVE10",                         // Promotional code for discount
  "destinations": [                              // For multi-destination trips
    {
      "address": "Piassa, Addis Ababa",
      "latitude": 9.0234,
      "longitude": 38.7456,
      "recipient": {
        "fullName": "John Doe",
        "phoneNumber": "+251911234567",
        "email": "john@email.com"
      }
    }
  ]
}
```

### Customer-Initiated Orders

#### **1. Standard One-Way Order (Cash on Delivery)**
```json
POST /orders/add
Authorization: Bearer {customer-jwt-token}

{
  "itemType": "PACKAGE",
  "tripType": "ONE_WAY",
  "paymentType": "CASH_ON_DELIVERY",
  "pickupAddress": "Bole, Addis Ababa",
  "pickupLatitude": 8.9806,
  "pickupLongitude": 38.7578,
  "deliveryAddress": "Kazanchis, Addis Ababa",
  "deliveryLatitude": 9.0127,
  "deliveryLongitude": 38.7619,
  "deliveryType": "STANDARD",
  "packageDetails": "Documents and small package",
  "description": "Regular delivery"
}
```

#### **2. Express Order with Telebirr Payment**
```json
POST /orders/add
Authorization: Bearer {customer-jwt-token}

{
  "itemType": "PACKAGE",
  "tripType": "ONE_WAY",
  "paymentType": "TELEBIRR",
  "pickupAddress": "Meskel Square, Addis Ababa",
  "pickupLatitude": 9.0127,
  "pickupLongitude": 38.7619,
  "deliveryAddress": "Piassa, Addis Ababa",
  "deliveryLatitude": 9.0234,
  "deliveryLongitude": 38.7456,
  "deliveryType": "EXPRESS",
  "packageDetails": "Urgent documents",
  "description": "Time-sensitive delivery"
}
```

#### **3. Round Trip Order with CBE Birr**
```json
POST /orders/add
Authorization: Bearer {customer-jwt-token}

{
  "itemType": "PACKAGE",
  "tripType": "ROUND_TRIP",
  "paymentType": "CBE_BIRR",
  "pickupAddress": "Bole, Addis Ababa",
  "pickupLatitude": 8.9806,
  "pickupLongitude": 38.7578,
  "deliveryAddress": "Kazanchis, Addis Ababa",
  "deliveryLatitude": 9.0127,
  "deliveryLongitude": 38.7619,
  "deliveryType": "STANDARD",
  "packageDetails": "Equipment pickup and return",
  "description": "Equipment delivery and return"
}
```

#### **4. Multi-Destination Order with Credit Card**
```json
POST /orders/add
Authorization: Bearer {customer-jwt-token}

{
  "itemType": "PACKAGE",
  "tripType": "MULTI_DESTINATION",
  "paymentType": "CREDIT_CARD",
  "pickupAddress": "Bole, Addis Ababa",
  "pickupLatitude": 8.9806,
  "pickupLongitude": 38.7578,
  "deliveryAddress": "Kazanchis, Addis Ababa",
  "deliveryLatitude": 9.0127,
  "deliveryLongitude": 38.7619,
  "deliveryType": "STANDARD",
  "packageDetails": "Multiple packages for different recipients",
  "destinations": [
    {
      "address": "Piassa, Addis Ababa",
      "latitude": 9.0234,
      "longitude": 38.7456,
      "recipient": {
        "fullName": "John Doe",
        "phoneNumber": "+251911234567",
        "email": "john@email.com"
      }
    },
    {
      "address": "Meskel Square, Addis Ababa",
      "latitude": 9.0127,
      "longitude": 38.7619,
      "recipient": {
        "fullName": "Jane Smith",
        "phoneNumber": "+251922345678",
        "email": "jane@email.com"
      }
    }
  ]
}
```

### Driver-Initiated Orders

#### **1. Same Person Order (isOrderForOthers: false)**
```json
POST /orders/driver-initiated/add
Authorization: Bearer {driver-jwt-token}

{
  "itemType": "PACKAGE",
  "tripType": "ONE_WAY",
  "paymentType": "CASH_ON_DELIVERY",
  "isOrderForOthers": false,
  "senderName": "Ahmed Mohammed",
  "senderPhone": "+251911234567",
  "senderEmail": "ahmed@email.com",
  "senderAddress": "Bole, Addis Ababa",
  "pickupAddress": "Bole, Addis Ababa",
  "pickupLatitude": 8.9806,
  "pickupLongitude": 38.7578,
  "deliveryAddress": "Kazanchis, Addis Ababa",
  "deliveryLatitude": 9.0127,
  "deliveryLongitude": 38.7619,
  "deliveryType": "STANDARD",
  "packageDetails": "Personal documents",
  "description": "Self-delivery"
}
```

#### **2. Different People Order (isOrderForOthers: true)**
```json
POST /orders/driver-initiated/add
Authorization: Bearer {driver-jwt-token}

{
  "itemType": "PACKAGE",
  "tripType": "ONE_WAY",
  "paymentType": "TELEBIRR",
  "isOrderForOthers": true,
  "senderName": "Fatima Ali",
  "senderPhone": "+251944567890",
  "senderEmail": "fatima@email.com",
  "senderAddress": "Meskel Square, Addis Ababa",
  "receiverName": "Omar Hassan",
  "receiverPhone": "+251955678901",
  "receiverEmail": "omar@email.com",
  "receiverAddress": "Piassa, Addis Ababa",
  "pickupAddress": "Meskel Square, Addis Ababa",
  "pickupLatitude": 9.0127,
  "pickupLongitude": 38.7619,
  "deliveryAddress": "Piassa, Addis Ababa",
  "deliveryLatitude": 9.0234,
  "deliveryLongitude": 38.7456,
  "deliveryType": "EXPRESS",
  "packageDetails": "Gift package",
  "description": "Birthday gift delivery"
}
```

#### **3. Round Trip with Existing Customer**
```json
POST /orders/driver-initiated/add
Authorization: Bearer {driver-jwt-token}

{
  "customerId": "existing-customer-uuid",
  "itemType": "PACKAGE",
  "tripType": "ROUND_TRIP",
  "paymentType": "CBE_BIRR",
  "isOrderForOthers": true,
  "senderName": "Yohannes Tadesse",
  "senderPhone": "+251966789012",
  "senderEmail": "yohannes@email.com",
  "senderAddress": "Bole, Addis Ababa",
  "receiverName": "Bethel Tekle",
  "receiverPhone": "+251977890123",
  "receiverEmail": "bethel@email.com",
  "receiverAddress": "Kazanchis, Addis Ababa",
  "pickupAddress": "Bole, Addis Ababa",
  "pickupLatitude": 8.9806,
  "pickupLongitude": 38.7578,
  "deliveryAddress": "Kazanchis, Addis Ababa",
  "deliveryLatitude": 9.0127,
  "deliveryLongitude": 38.7619,
  "deliveryType": "STANDARD",
  "packageDetails": "Equipment delivery and return",
  "description": "Equipment rental service"
}
```

#### **4. Multi-Destination Driver Order**
```json
POST /orders/driver-initiated/add
Authorization: Bearer {driver-jwt-token}

{
  "itemType": "PACKAGE",
  "tripType": "MULTI_DESTINATION",
  "paymentType": "BANK_TRANSFER",
  "isOrderForOthers": true,
  "senderName": "Dawit Kebede",
  "senderPhone": "+251988901234",
  "senderEmail": "dawit@email.com",
  "senderAddress": "Bole, Addis Ababa",
  "pickupAddress": "Bole, Addis Ababa",
  "pickupLatitude": 8.9806,
  "pickupLongitude": 38.7578,
  "deliveryAddress": "Kazanchis, Addis Ababa",
  "deliveryLatitude": 9.0127,
  "deliveryLongitude": 38.7619,
  "deliveryType": "STANDARD",
  "packageDetails": "Multiple business packages",
  "destinations": [
    {
      "address": "Piassa, Addis Ababa",
      "latitude": 9.0234,
      "longitude": 38.7456,
      "recipient": {
        "fullName": "Abebe Kebede",
        "phoneNumber": "+251999012345",
        "email": "abebe@email.com"
      }
    },
    {
      "address": "Meskel Square, Addis Ababa",
      "latitude": 9.0127,
      "longitude": 38.7619,
      "recipient": {
        "fullName": "Tigist Haile",
        "phoneNumber": "+251900123456",
        "email": "tigist@email.com"
      }
    }
  ]
}
```

#### **5. Scheduled Delivery Order**
```json
POST /orders/driver-initiated/add
Authorization: Bearer {driver-jwt-token}

{
  "itemType": "PACKAGE",
  "tripType": "ONE_WAY",
  "paymentType": "DIGITAL_WALLET",
  "isOrderForOthers": true,
  "senderName": "Martha Assefa",
  "senderPhone": "+251911234567",
  "senderEmail": "martha@email.com",
  "senderAddress": "Bole, Addis Ababa",
  "receiverName": "Solomon Bekele",
  "receiverPhone": "+251922345678",
  "receiverEmail": "solomon@email.com",
  "receiverAddress": "Kazanchis, Addis Ababa",
  "pickupAddress": "Bole, Addis Ababa",
  "pickupLatitude": 8.9806,
  "pickupLongitude": 38.7578,
  "deliveryAddress": "Kazanchis, Addis Ababa",
  "deliveryLatitude": 9.0127,
  "deliveryLongitude": 38.7619,
  "deliveryType": "SCHEDULED",
  "scheduledDateTime": "2024-01-15T14:00:00Z",
  "packageDetails": "Scheduled delivery package",
  "description": "Scheduled delivery for business hours"
}
```

### Order Status Flow Examples

#### **Pending Order Response**
```json
{
  "id": "order-uuid",
  "customerId": "customer-uuid",
  "driverId": null,
  "status": "PENDING",
  "paymentType": "TELEBIRR",
  "amount": 25.50,
  "finalAmount": 25.50,
  "estimatedDistance": 8.5,
  "estimatedDuration": 26,
  "isDriverInitiated": false,
  "isOrderForOthers": true,
  "senderName": "John Doe",
  "senderPhone": "+251911234567",
  "receiverName": "Jane Smith",
  "receiverPhone": "+251922345678",
  "pickupAddress": "Bole, Addis Ababa",
  "deliveryAddress": "Kazanchis, Addis Ababa",
  "createdAt": "2024-01-10T10:30:00Z"
}
```

#### **Accepted Order Response**
```json
{
  "id": "order-uuid",
  "customerId": "customer-uuid",
  "driverId": "driver-uuid",
  "status": "ACCEPTED",
  "paymentType": "CASH_ON_DELIVERY",
  "amount": 30.00,
  "finalAmount": 30.00,
  "estimatedDistance": 12.0,
  "estimatedDuration": 36,
  "isDriverInitiated": true,
  "isOrderForOthers": false,
  "senderName": "Ahmed Mohammed",
  "senderPhone": "+251911234567",
  "receiverName": "Ahmed Mohammed",
  "receiverPhone": "+251911234567",
  "pickupAddress": "Bole, Addis Ababa",
  "deliveryAddress": "Kazanchis, Addis Ababa",
  "delivery": {
    "id": "delivery-uuid",
    "driverId": "driver-uuid",
    "status": "ACCEPTED",
    "driverEarnings": 24.00
  },
  "createdAt": "2024-01-10T10:30:00Z"
}
```

## Usage Examples

### Customer Creating Order with Telebirr
```typescript
const orderData = {
  itemType: ItemType.PACKAGE,
  tripType: TripType.ONE_WAY,
  paymentType: PaymentType.TELEBIRR,
  pickupAddress: "Bole, Addis Ababa",
  pickupLatitude: 8.9806,
  pickupLongitude: 38.7578,
  deliveryAddress: "Kazanchis, Addis Ababa",
  deliveryLatitude: 9.0127,
  deliveryLongitude: 38.7619,
  deliveryType: DeliveryType.STANDARD,
  packageDetails: "Electronics package",
  description: "Handle with care"
};

const order = await orderService.createOrder(customerId, orderData);
```

### Driver Creating Order with Cash on Delivery
```typescript
const driverOrderData = {
  customerId: "customer-uuid",
  itemType: ItemType.PACKAGE,
  tripType: TripType.ROUND_TRIP,
  paymentType: PaymentType.CASH_ON_DELIVERY,
  senderName: "John Doe",
  senderPhone: "+251911234567",
  senderAddress: "Bole, Addis Ababa",
  receiverName: "Jane Smith",
  receiverPhone: "+251922345678",
  receiverAddress: "Kazanchis, Addis Ababa",
  pickupAddress: "Bole, Addis Ababa",
  deliveryAddress: "Kazanchis, Addis Ababa",
  packageDetails: "Documents"
};

const order = await orderService.createDriverInitiatedOrder(driverId, driverOrderData);
```

### Updating Payment Type
```typescript
const updateData = {
  paymentType: PaymentType.CBE_BIRR,
  paymentReference: "CBE987654321",
  transactionId: "TXN123456789",
  paymentNotes: "Payment completed via CBE mobile banking"
};

const updatedOrder = await orderService.updatePaymentType(orderId, customerId, updateData);
```

## Business Logic

### isOrderForOthers Field Logic
The `isOrderForOthers` field controls whether the sender and receiver are different people:

- **`isOrderForOthers: false`**: Sender and receiver are the same person
  - Only `senderName`, `senderPhone`, `senderEmail`, `senderAddress` are required
  - Receiver fields (`receiverName`, `receiverPhone`, `receiverEmail`, `receiverAddress`) are automatically set to sender values
  - No need to provide receiver information

- **`isOrderForOthers: true`**: Sender and receiver are different people
  - Both sender and receiver information must be provided
  - All receiver fields are required when `isOrderForOthers` is true

### Payment Type Validation
- Payment type can only be updated for orders that are not delivered or cancelled
- Default payment type is `CASH_ON_DELIVERY`
- All payment types are valid for all order types (customer-initiated and driver-initiated)

### Payment Processing Flow
1. **Order Creation**: Customer/driver selects payment type during order creation
2. **Payment Processing**: For non-cash payments, integrate with payment gateways
3. **Payment Confirmation**: Update order with payment reference and transaction ID
4. **Order Fulfillment**: Proceed with delivery based on payment status

### Ethiopian Payment Integration
- **Telebirr**: Integrate with Ethio Telecom Telebirr API
- **CBE Birr**: Integrate with Commercial Bank of Ethiopia API
- **Bank Deposit**: Generate deposit slips and track payments

## Error Handling

### Common Error Scenarios
1. **Invalid Payment Type**: Returns 400 Bad Request
2. **Order Not Found**: Returns 404 Not Found
3. **Order Already Delivered**: Returns 400 Bad Request
4. **Unauthorized Access**: Returns 401 Unauthorized

### Error Response Format
```json
{
  "statusCode": 400,
  "message": "Cannot update payment type for delivered or cancelled orders",
  "error": "Bad Request"
}
```

## Testing

### Unit Tests
```typescript
describe('Payment Type Integration', () => {
  it('should create order with Telebirr payment type', async () => {
    const orderData = {
      paymentType: PaymentType.TELEBIRR,
      // ... other fields
    };
    
    const result = await orderService.createOrder(customerId, orderData);
    expect(result.paymentType).toBe(PaymentType.TELEBIRR);
  });

  it('should update payment type successfully', async () => {
    const updateData = {
      paymentType: PaymentType.CBE_BIRR,
      paymentReference: 'CBE123'
    };
    
    const result = await orderService.updatePaymentType(orderId, customerId, updateData);
    expect(result.paymentType).toBe(PaymentType.CBE_BIRR);
  });
});
```

### Integration Tests
```typescript
describe('Payment Type API', () => {
  it('should create order with payment type', async () => {
    const response = await request(app.getHttpServer())
      .post('/orders/add')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        paymentType: 'TELEBIRR',
        // ... other fields
      });
    
    expect(response.status).toBe(201);
    expect(response.body.paymentType).toBe('TELEBIRR');
  });
});
```

## Security Considerations

1. **Payment Data**: Never store sensitive payment information (card numbers, PINs)
2. **Transaction IDs**: Store only non-sensitive transaction references
3. **Access Control**: Only customers can update their own order payment types
4. **Audit Trail**: Log all payment type changes for security monitoring

## Migration Guide

### Running the Migration
```bash
# Generate migration
npm run migration:generate -- -n AddPaymentTypeToOrders

# Run migration
npm run migration:run
```

### Rollback
```bash
# Revert migration
npm run migration:revert
```

## Future Enhancements

1. **Payment Gateway Integration**: Integrate with actual payment gateways
2. **Payment Status Tracking**: Add payment status field and tracking
3. **Refund Processing**: Implement refund functionality
4. **Payment Analytics**: Advanced payment analytics and reporting
5. **Multi-Currency Support**: Support for multiple currencies
6. **Payment Scheduling**: Allow scheduled payments for recurring orders

## Support

For questions or issues related to payment type integration, please contact the development team or refer to the API documentation.

### Driver Approval Flow
1. **Driver registers** → `approvalStatus: PENDING`
2. **Admin approves with vehicle** → `approvalStatus: APPROVED`, `isPhoneVerified: true`
3. **Driver can now** → Create orders, accept orders, view nearby orders

### Available Driver Approval Endpoints
```bash
# Approve driver with vehicle (recommended)
PUT /drivers/{driver-id}/approve-with-vehicle
Authorization: Bearer {admin-token}

# Reject driver
PUT /drivers/{driver-id}/reject
Authorization: Bearer {admin-token}
```

### Test the Fix
```bash
# Approve the driver with vehicle
PUT /drivers/{driver-id}/approve-with-vehicle
Authorization: Bearer {admin-token}

# Then try creating the driver-initiated order
POST /orders/driver-initiated/add
Authorization: Bearer {driver-token}
```

## Delivery Completion and Rating System

### Flow Overview
1. **Driver delivers package** → Updates delivery status to `DELIVERED` via DeliveryController
2. **Customer rates driver** → Rates the delivery service via OrderController
3. **Driver rating updated** → Driver's average rating and total ratings are automatically updated

### Driver Completes Delivery
**PUT** `/delivery/:id/status/DELIVERED`

```json
PUT /delivery/delivery-uuid/status/DELIVERED
Authorization: Bearer {driver-jwt-token}

Response:
{
  "delivery": {
    "id": "delivery-uuid",
    "orderId": "order-uuid",
    "driverId": "driver-uuid",
    "status": "COMPLETED",
    "dropoffTime": "2024-01-10T15:30:00Z",
    "isCompleted": true
  },
  "order": {
    "id": "order-uuid",
    "status": "DELIVERED",
    "completedAt": "2024-01-10T15:30:00Z"
  }
}
```

### Customer Rates Driver
**POST** `/orders/:id/rate`

```json
POST /orders/order-uuid/rate
Authorization: Bearer {customer-jwt-token}
Content-Type: application/json

{
  "rating": 5,
  "feedback": "Excellent service! Driver was very professional and delivered on time."
}

Response:
{
  "message": "Delivery rated successfully",
  "order": {
    "id": "order-uuid",
    "customerRating": 5,
    "customerFeedback": "Excellent service! Driver was very professional and delivered on time.",
    "ratedAt": "2024-01-10T16:00:00Z"
  }
}
```

### Rating Rules
- **Rating Range**: 1-5 stars (1 = Poor, 5 = Excellent)
- **Who can rate**: Only the customer who placed the order
- **When to rate**: Only after order status is `DELIVERED`
- **One-time rating**: Each order can only be rated once
- **Optional feedback**: Customer can provide additional comments

### Driver Rating Statistics
After a customer rates a delivery:
- Driver's `averageRating` is automatically recalculated
- Driver's `totalRatings` count is incremented
- Rating is stored in the order for reference

### Example Rating Scenarios

#### **Excellent Service (5 stars)**
```json
{
  "rating": 5,
  "feedback": "Perfect delivery! Driver was punctual, professional, and handled my package with care. Highly recommended!"
}
```

#### **Good Service (4 stars)**
```json
{
  "rating": 4,
  "feedback": "Good service overall. Driver was on time and package arrived safely."
}
```

#### **Average Service (3 stars)**
```json
{
  "rating": 3,
  "feedback": "Service was okay. Delivery was a bit late but package arrived safely."
}
```

#### **Poor Service (2 stars)**
```json
{
  "rating": 2,
  "feedback": "Driver was late and didn't communicate well. Package arrived but service could be better."
}
```

#### **Very Poor Service (1 star)**
```json
{
  "rating": 1,
  "feedback": "Terrible service. Driver was very late, unprofessional, and package was damaged."
}
```

### Error Responses

#### **Order Not Found**
```json
{
  "statusCode": 404,
  "message": "Order not found",
  "error": "Not Found"
}
```

#### **Order Not Delivered**
```json
{
  "statusCode": 400,
  "message": "Order must be delivered before rating",
  "error": "Bad Request"
}
```

#### **Already Rated**
```json
{
  "statusCode": 400,
  "message": "Order has already been rated",
  "error": "Bad Request"
}
```

#### **Invalid Rating**
```json
{
  "statusCode": 400,
  "message": "Rating must be between 1 and 5",
  "error": "Bad Request"
}
```

### Get Driver Rating Statistics
**GET** `/drivers/:id/stats`

```json
GET /drivers/driver-uuid/stats
Authorization: Bearer {admin-jwt-token}

Response:
{
  "totalDeliveries": 150,
  "completedDeliveries": 145,
  "cancelledDeliveries": 5,
  "completionRate": 96.67,
  "totalEarnings": 2500.00,
  "averageRating": 4.5,
  "totalRatings": 120
}
```

## Sample Order Data 