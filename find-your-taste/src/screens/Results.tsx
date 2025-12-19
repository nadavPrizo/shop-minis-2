/**
 * Results Screen
 * 
 * Displays the trip kit with 4 categories and product search results
 */

import { useState, useMemo, useEffect } from 'react';
import { useProductSearch, Button } from '@shopify/shop-minis-react';
import type { Answers, Category } from '../lib/types';
import { buildQueries, getFallbackQueries } from '../lib/queryBuilder';
import { CategorySection } from '../components/CategorySection';

interface ResultsProps {
  answers: Answers;
  onStartOver: () => void;
}

export function Results({ answers, onStartOver }: ResultsProps) {
  const queries = useMemo(() => buildQueries(answers), [answers]);
  const fallbackQueries = useMemo(() => getFallbackQueries(), []);

  // State for fallback searches (use category keys)
  const [useFallback, setUseFallback] = useState<Record<Category, boolean>>({
    Clothing: false,
    Essentials: false,
    Toiletries: false,
    Tech: false,
  });

  // Primary searches for each category
  const clothingSearchPrimary = useProductSearch({
    query: queries.clothing,
    first: 10,
    skip: useFallback.Clothing,
  });

  const clothingSearchFallback = useProductSearch({
    query: fallbackQueries.clothing,
    first: 10,
    skip: !useFallback.Clothing,
  });

  const essentialsSearchPrimary = useProductSearch({
    query: queries.essentials,
    first: 10,
    skip: useFallback.Essentials,
  });

  const essentialsSearchFallback = useProductSearch({
    query: fallbackQueries.essentials,
    first: 10,
    skip: !useFallback.Essentials,
  });

  const toiletriesSearchPrimary = useProductSearch({
    query: queries.toiletries,
    first: 10,
    skip: useFallback.Toiletries,
  });

  const toiletriesSearchFallback = useProductSearch({
    query: fallbackQueries.toiletries,
    first: 10,
    skip: !useFallback.Toiletries,
  });

  const techSearchPrimary = useProductSearch({
    query: queries.tech,
    first: 10,
    skip: useFallback.Tech,
  });

  const techSearchFallback = useProductSearch({
    query: fallbackQueries.tech,
    first: 10,
    skip: !useFallback.Tech,
  });

  // Combine primary and fallback results
  const clothingSearch = useFallback.Clothing ? clothingSearchFallback : clothingSearchPrimary;
  const essentialsSearch = useFallback.Essentials ? essentialsSearchFallback : essentialsSearchPrimary;
  const toiletriesSearch = useFallback.Toiletries ? toiletriesSearchFallback : toiletriesSearchPrimary;
  const techSearch = useFallback.Tech ? techSearchFallback : techSearchPrimary;

  // Automatically switch to fallback if primary search returns 0 results
  useEffect(() => {
    if (!useFallback.Clothing && clothingSearchPrimary.products && clothingSearchPrimary.products.length === 0 && !clothingSearchPrimary.loading) {
      setUseFallback((prev) => ({ ...prev, Clothing: true }));
    }
  }, [clothingSearchPrimary.products, clothingSearchPrimary.loading, useFallback.Clothing]);

  useEffect(() => {
    if (!useFallback.Essentials && essentialsSearchPrimary.products && essentialsSearchPrimary.products.length === 0 && !essentialsSearchPrimary.loading) {
      setUseFallback((prev) => ({ ...prev, Essentials: true }));
    }
  }, [essentialsSearchPrimary.products, essentialsSearchPrimary.loading, useFallback.Essentials]);

  useEffect(() => {
    if (!useFallback.Toiletries && toiletriesSearchPrimary.products && toiletriesSearchPrimary.products.length === 0 && !toiletriesSearchPrimary.loading) {
      setUseFallback((prev) => ({ ...prev, Toiletries: true }));
    }
  }, [toiletriesSearchPrimary.products, toiletriesSearchPrimary.loading, useFallback.Toiletries]);

  useEffect(() => {
    if (!useFallback.Tech && techSearchPrimary.products && techSearchPrimary.products.length === 0 && !techSearchPrimary.loading) {
      setUseFallback((prev) => ({ ...prev, Tech: true }));
    }
  }, [techSearchPrimary.products, techSearchPrimary.loading, useFallback.Tech]);

  // Build summary text
  const summaryText = useMemo(() => {
    const parts: string[] = [];
    if (answers.tripLength) parts.push(answers.tripLength);
    if (answers.destinationType) {
      const destMap: Record<Answers['destinationType'] | null, string> = {
        city: 'city',
        nature: 'nature',
        beach: 'beach',
        cold: 'cold destination',
        null: '',
      };
      parts.push(destMap[answers.destinationType] + ' trip');
    }
    if (answers.climate) {
      const climateMap: Record<Answers['climate'] | null, string> = {
        hot: 'Hot',
        mild: 'Mild',
        cold: 'Cold',
        rainy: 'Rainy',
        null: '',
      };
      parts.push(climateMap[answers.climate]);
    }
    if (answers.travelStyle) {
      const styleMap: Record<Answers['travelStyle'] | null, string> = {
        light: 'Travel light',
        balanced: 'Balanced',
        'fully-prepared': 'Bring everything',
        null: '',
      };
      parts.push(styleMap[answers.travelStyle]);
    }
    return `Built for a ${parts.join(' · ')}`;
  }, [answers]);

  const handleSearchAgain = (category: Category) => {
    // Reset to primary query and let the useEffect handle fallback
    setUseFallback((prev) => ({ ...prev, [category]: false }));
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header with summary - fixed at top */}
      <div className="shrink-0 p-4 border-b border-gray-200 bg-white">
        <h1 className="text-2xl font-bold mb-2 text-gray-900">Your Trip Kit</h1>
        <p className="text-sm text-gray-600">{summaryText}</p>
      </div>

      {/* Category sections - scrollable middle */}
      <div className="flex-1 overflow-y-auto p-4 min-h-0">
        <CategorySection
          category="Clothing"
          products={clothingSearch.products || null}
          loading={clothingSearch.loading}
          onSearchAgain={
            (!clothingSearch.products || clothingSearch.products.length === 0) && useFallback.Clothing
              ? () => handleSearchAgain('Clothing')
              : undefined
          }
        />

        <CategorySection
          category="Essentials"
          products={essentialsSearch.products || null}
          loading={essentialsSearch.loading}
          onSearchAgain={
            (!essentialsSearch.products || essentialsSearch.products.length === 0) && useFallback.Essentials
              ? () => handleSearchAgain('Essentials')
              : undefined
          }
        />

        <CategorySection
          category="Toiletries"
          products={toiletriesSearch.products || null}
          loading={toiletriesSearch.loading}
          onSearchAgain={
            (!toiletriesSearch.products || toiletriesSearch.products.length === 0) && useFallback.Toiletries
              ? () => handleSearchAgain('Toiletries')
              : undefined
          }
        />

        <CategorySection
          category="Tech"
          products={techSearch.products || null}
          loading={techSearch.loading}
          onSearchAgain={
            (!techSearch.products || techSearch.products.length === 0) && useFallback.Tech
              ? () => handleSearchAgain('Tech')
              : undefined
          }
        />
      </div>

      {/* Start Over button - fixed at bottom, always visible */}
      <div className="shrink-0 p-4 bg-white border-t border-gray-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
        <Button
          variant="default"
          size="lg"
          className="w-full"
          onClick={onStartOver}
        >
          Start over
        </Button>
      </div>
    </div>
  );
}

