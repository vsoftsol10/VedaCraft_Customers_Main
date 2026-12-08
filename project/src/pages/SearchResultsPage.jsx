import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { searchProducts } from '../services/productApi';
import ProductCard from '../components/Products/ProductCard';
import { mapApiProductToProduct } from '../types/product';
import { useAuth } from '../context/AuthContext';

export default function SearchResultsPage() {
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const { selectedLocation } = useAuth();
    const query = searchParams.get('q') || '';
    const [results, setResults] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let mounted = true;
        const fetchResults = async () => {
            if (query.trim() === '') {
                setResults([]);
                setIsLoading(false);
                return;
            }
            try {
                setIsLoading(true);
                const response = await searchProducts(query, { limit: 100 });
                if (mounted) {
                    const mapped = response.products.map((p) => mapApiProductToProduct(p));
                    setResults(mapped);
                }
            }
            catch (error) {
                console.warn('Backend search API failed:', error);
                if (mounted) {
                    setResults([]);
                }
            }
            finally {
                if (mounted)
                    setIsLoading(false);
            }
        };
        fetchResults();
        return () => {
            mounted = false;
        };
    }, [query, selectedLocation]);

    return (<div className="bg-white min-h-[calc(100vh-140px)]">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          {t('searchResults.resultsFor', { query, defaultValue: `Search Results for "${query}"` })}
        </h1>

        {isLoading ? (<div className="flex justify-center py-20">
            <p className="text-gray-500 font-medium">{t('searchResults.searching', 'Searching...')}</p>
          </div>) : results.length > 0 ? (<div className="flex gap-2 overflow-x-auto pb-4">
            {results.map((product) => (<ProductCard key={product.id} product={product}/>))}
          </div>) : (<div className="text-center py-20 bg-gray-50 rounded-xl border border-gray-100">
            <h2 className="text-xl text-gray-700 font-bold">{t('searchResults.noProducts', 'No products found matching your search.')}</h2>
            <p className="text-sm text-gray-500 mt-2">{t('searchResults.checkSpelling', 'Try checking your spelling or use more general terms like "food" or "eco".')}</p>
          </div>)}
      </div>
    </div>);
}
