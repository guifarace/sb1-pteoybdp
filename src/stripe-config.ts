export interface Product {
  id: string;
  priceId: string;
  name: string;
  description: string;
  price: number;
  mode: 'subscription';
}

export const products: Product[] = [
  {
    id: 'prod_T1gbm7pmQxmbXe',
    priceId: 'price_1S5dEMQHXMMX4JV9BnQW65oe',
    name: 'Yearly',
    description: 'Annual subscription plan with full access to all features',
    price: 180.00,
    mode: 'subscription'
  },
  {
    id: 'prod_T1gaqSm3A6Bg3S',
    priceId: 'price_1S5dCxQHXMMX4JV9hzHc1Vlz',
    name: 'Monthly',
    description: 'Monthly subscription plan with full access to all features',
    price: 20.00,
    mode: 'subscription'
  }
];

export function getProductByPriceId(priceId: string): Product | undefined {
  return products.find(product => product.priceId === priceId);
}

export function getProductById(id: string): Product | undefined {
  return products.find(product => product.id === id);
}