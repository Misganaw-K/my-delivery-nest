export interface RecipientInfo {
  fullName: string;
  phoneNumber: string;
  notes?: string;
}

export interface Destination {
  order: number;
  address: string;
  latitude: number;
  longitude: number;
  description: string;
  recipient: RecipientInfo;
  items?: string[];
  instructions?: string;
  deliveryStatus?: {
    status: string; // e.g., 'PENDING', 'IN_TRANSIT', 'DELIVERED'
    deliveredAt?: Date;
  };
} 