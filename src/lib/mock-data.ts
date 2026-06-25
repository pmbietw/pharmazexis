export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'SALESMAN' | 'DISTRIBUTOR';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
}

export interface Product {
  id: string;
  name: string;
  formula: string;
  mrp: number;
  ptr: number; // Price to Retailer
  pts: number; // Price to Stockist
  companyRate: number;
  packing: string;
  gstPercent: number; // Pre-configured GST
  status: 'Available' | 'Out of Stock' | 'Discontinued';
  image: string;
  description?: string;
}

export type OrderStatus = 'Pending' | 'Approved' | 'Dispatched' | 'Delivered' | 'Rejected';

export interface Order {
  id: string;
  customerName: string;
  salesmanName: string;
  date: string;
  status: OrderStatus;
  totalAmount: number; // Taxable
  totalGst: number;
  grandTotal: number; // With GST
  paymentReceived: number; // Collected amount
  items: {
    productId: string;
    productName: string;
    quantity: number;
    price: number;
    gstPercent: number;
    subtotal: number;
  }[];
  remarks?: string;
  priority: boolean;
}

export interface Customer {
  id: string;
  name: string;
  address: string;
  location?: { lat: number; lng: number };
  lastVisit?: string;
}

export const MOCK_USERS: User[] = [
  { id: '1', name: 'Dr. Zexiss', email: 'owner@zexiss.com', role: 'SUPER_ADMIN', avatar: 'https://picsum.photos/seed/u1/100/100' },
  { id: '2', name: 'Amit Kumar', email: 'amit@zexiss.com', role: 'SALESMAN', avatar: 'https://picsum.photos/seed/u2/100/100' },
  { id: '3', name: 'Rahul Sharma', email: 'rahul@zexiss.com', role: 'SALESMAN', avatar: 'https://picsum.photos/seed/u3/100/100' },
];

export const MOCK_PRODUCTS: Product[] = [
  { id: 'p1', name: 'Parazex 500', formula: 'Paracetamol 500mg', mrp: 40, ptr: 28, pts: 25, companyRate: 15, packing: '10x10', gstPercent: 12, status: 'Available', image: 'https://picsum.photos/seed/p1/400/300' },
  { id: 'p2', name: 'Amoxiss 250', formula: 'Amoxicillin 250mg', mrp: 120, ptr: 85, pts: 78, companyRate: 45, packing: '10x1x10', gstPercent: 12, status: 'Available', image: 'https://picsum.photos/seed/p2/400/300' },
  { id: 'p3', name: 'Zexi-Cold', formula: 'Cetirizine + Phenylephrine', mrp: 65, ptr: 45, pts: 40, companyRate: 22, packing: '10x10', gstPercent: 5, status: 'Available', image: 'https://picsum.photos/seed/p3/400/300' },
  { id: 'p4', name: 'Vitazex Multi', formula: 'Multivitamin Complex', mrp: 150, ptr: 110, pts: 100, companyRate: 60, packing: '30 Caps Bottle', gstPercent: 18, status: 'Out of Stock', image: 'https://picsum.photos/seed/p4/400/300' },
];

export const MOCK_ORDERS: Order[] = [
  { id: 'ORD-001', customerName: 'Lifeline Pharmacy', salesmanName: 'Amit Kumar', date: '2023-10-24', status: 'Pending', totalAmount: 4500, totalGst: 540, grandTotal: 5040, paymentReceived: 2000, priority: true, items: [{ productId: 'p1', productName: 'Parazex 500', quantity: 100, price: 28, gstPercent: 12, subtotal: 2800 }] },
];

export const MOCK_CUSTOMERS: Customer[] = [
  { id: 'c1', name: 'Lifeline Pharmacy', address: 'Main Market, Delhi', lastVisit: '2023-10-24' },
  { id: 'c2', name: 'Wellness Medicals', address: 'Sector 15, Gurgaon', lastVisit: '2023-10-20' },
  { id: 'c3', name: 'City Pharma', address: 'Civil Lines, Noida', lastVisit: '2023-10-23' },
];
