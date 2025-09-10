import React from 'react';
import { PricingCard } from '../components/pricing/PricingCard';
import { products } from '../stripe-config';

export function PricingPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
            Choose Your Plan
          </h2>
          <p className="mt-4 text-xl text-gray-600">
            Select the perfect plan for your child's growth tracking needs
          </p>
        </div>
        
        <div className="mt-12 grid gap-8 lg:grid-cols-2 lg:gap-x-8 max-w-4xl mx-auto">
          {products.map((product, index) => (
            <PricingCard 
              key={product.id} 
              product={product} 
              isPopular={product.name.toLowerCase() === 'yearly'}
            />
          ))}
        </div>
        
        <div className="mt-12 text-center">
          <p className="text-gray-600">
            All plans include a 30-day money-back guarantee
          </p>
        </div>
      </div>
    </div>
  );
}