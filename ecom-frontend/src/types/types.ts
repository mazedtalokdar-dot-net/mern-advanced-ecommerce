export interface IVariant {
  _id?: string;
  color: string;
  size: string;
  sku: string;
  stock: number;
}

export interface ICategory {
  _id: string;
  name: string;
  slug: string;
}

export interface IProduct {
  _id: string;
  name: string;
  description: string;
  category: ICategory;
  basePrice: number;
  images: string[];
  variants: IVariant[];
}
export interface ICartItem {
  product: string; // The Master Product ID
  name: string;
  sku: string; // The specific variant ID
  price: number;
  quantity: number;
  image: string;
  color: string;
  size: string;
  stock: number; // We need this to prevent them from adding more than we have!
}
export interface IUser {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  isAdmin: boolean;
  token: string;
}
