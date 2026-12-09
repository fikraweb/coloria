import type { brand, Product } from './data';

export type StoreSettings = typeof brand;
export type StoreData = { settings: StoreSettings; products: Product[] };

export const orderStatuses = ['nouvelle', 'confirmée', 'expédiée', 'livrée', 'annulée'] as const;
export type OrderStatus = typeof orderStatuses[number];
export type OrderLine = { slug: string; name: string; variation: string; quantity: number; price: number | null };
export type CustomerDetails = { name: string; phone: string; city: string; address: string; note: string };
export type StoreOrder = {
  id: string;
  createdAt: string;
  status: OrderStatus;
  customer: CustomerDetails;
  items: OrderLine[];
  cashOnDelivery: boolean;
  subtotal: number;
};
