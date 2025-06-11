export interface RecipientInfo {
  fullName: string;
  phoneNumber: string;
  email?: string;
  notes?: string;
}

export interface Destination {
  address: string;
  latitude: number;
  longitude: number;
  order: number;
  recipient?: RecipientInfo;
} 