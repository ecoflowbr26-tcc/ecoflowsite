export interface User {
  id: number;
  email: string;
  name: string;
  bio?: string;
  photo_url?: string;
}

export interface Product {
  id: number;
  seller_id: number;
  seller_name?: string;
  seller_bio?: string;
  title: string;
  description: string;
  material: string;
  price: number;
  category: string;
  image_url: string; // This will store the JSON string of URLs
  impact_info: string;
  created_at: string;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Order {
  id: number;
  buyer_id: number;
  total_price: number;
  status: string;
  created_at: string;
  product_titles?: string;
}

export interface UserProfile extends User {
  products: Product[];
  purchases: Order[];
}
