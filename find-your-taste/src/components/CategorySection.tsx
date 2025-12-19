/**
 * CategorySection Component
 * 
 * Displays a category with title, up to 10 product cards, optional subtitle, and fallback UI
 */

import { ProductCard, Button } from '@shopify/shop-minis-react';
import type { Product } from '@shopify/shop-minis-react';
import type { Category } from '../lib/types';

interface CategorySectionProps {
  category: Category;
  products: Product[] | null;
  subtitle?: string;
  onSearchAgain?: () => void;
  loading?: boolean;
}

const CATEGORY_TITLES: Record<Category, string> = {
  Clothing: 'Clothing',
  Essentials: 'Essentials',
  Toiletries: 'Toiletries',
  Tech: 'Tech',
};

export function CategorySection({
  category,
  products,
  subtitle,
  onSearchAgain,
  loading = false,
}: CategorySectionProps) {
  const hasProducts = products && products.length > 0;
  const displayProducts = hasProducts ? products.slice(0, 10) : [];

  return (
    <div className="mb-8">
      {/* Category title */}
      <h2 className="text-xl font-bold mb-2 text-gray-900">
        {CATEGORY_TITLES[category]}
      </h2>

      {/* Optional subtitle */}
      {subtitle && (
        <p className="text-sm text-gray-600 mb-4">{subtitle}</p>
      )}

      {/* Products or fallback */}
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <p className="text-gray-500">Loading products...</p>
        </div>
      ) : hasProducts ? (
        <div 
          className="overflow-x-auto -mx-4 px-4" 
          style={{ 
            scrollbarWidth: 'none', 
            msOverflowStyle: 'none',
            WebkitOverflowScrolling: 'touch'
          }}
        >
          <style>{`
            .overflow-x-auto::-webkit-scrollbar {
              display: none;
            }
          `}</style>
          <div className="flex gap-3" style={{ scrollSnapType: 'x mandatory' }}>
            {displayProducts.map((product) => (
              <div 
                key={product.id} 
                className="shrink-0" 
                style={{ 
                  scrollSnapAlign: 'start', 
                  width: 'calc(75% - 0.75rem)',
                  minWidth: '200px',
                  maxWidth: '280px'
                }}
              >
                <ProductCard
                  product={product}
                  variant="default"
                  touchable={true}
                  favoriteButtonDisabled={false}
                />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-8 bg-gray-50 rounded-lg">
          <p className="text-gray-600 mb-4 text-center">
            No products found for this category
          </p>
          {onSearchAgain && (
            <Button
              variant="secondary"
              size="default"
              onClick={onSearchAgain}
            >
              Search again
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

