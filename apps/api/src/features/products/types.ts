export type ProductInput = {
  name: string;
  sku: string;
  description: string;
  price: number;
  costPrice: string;
  stock: number;
  isPublished: boolean;
};

export type ProductUpdateInput = {
  name?: string;
  description?: string;
  price?: number;
  costPrice?: string;
  stock?: number;
  isPublished?: boolean;
};
