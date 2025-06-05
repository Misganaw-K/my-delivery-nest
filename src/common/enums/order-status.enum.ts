export enum OrderStatus {
  PENDING = 'PENDING',       // Initial state when order is created
  CONFIRMED = 'CONFIRMED',   // Order is confirmed and ready for driver assignment
  ACCEPTED = 'ACCEPTED',     // Driver has accepted the order
  PICKED_UP = 'PICKED_UP',   // Driver has picked up the order
  IN_TRANSIT = 'IN_TRANSIT', // Order is being delivered
  DELIVERED = 'DELIVERED',   // Order has been delivered successfully
  CANCELLED = 'CANCELLED',   // Order was cancelled
  FAILED = 'FAILED'         // Delivery failed
}
