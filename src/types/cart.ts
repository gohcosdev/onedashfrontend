export interface CartItemData {
  id: number;
  quantity: number;
  line_price_incl_tax: number;
  product_title: string;
  product_image: string;
  domains: string[];
  billing_term: string;
  product_class: string;
}