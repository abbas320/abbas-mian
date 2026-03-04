export interface Medicine {
  id: number;
  name: string;
  category: string;
  description: string;
  price: number;
  stock_quantity: number;
  expiry_date: string;
  supplier_id: number;
  created_at: string;
}

export interface Supplier {
  id: number;
  name: string;
  contact_person: string;
  phone: string;
  email: string;
  address: string;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  address: string;
}

export interface Invoice {
  id: number;
  customer_id: number;
  customer_name?: string;
  customer_phone?: string;
  customer_address?: string;
  total_amount: number;
  tax: number;
  discount: number;
  payment_status: string;
  created_at: string;
  items?: (InvoiceItem & { medicine_name: string })[];
}

export interface InvoiceItem {
  medicine_id: number;
  name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface DashboardStats {
  totalSales: number;
  medicineCount: number;
  lowStock: number;
  expiredSoon: number;
}
