import { useEffect, useState } from 'react';
import { ArrowLeft, Package, Star, Store } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ProductCard from '../components/Products/ProductCard';
import { getStoreCatalog } from '../services/productApi';
import { mapApiProductToProduct } from '../types/product';

export default function ShopPage() {
  const { sellerId } = useParams();
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [store, setStore] = useState(location.state?.store || null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadShop = async () => {
      setLoading(true);
      try {
        const result = await getStoreCatalog(sellerId);
        if (!mounted) return;
        if (result.store) setStore(result.store);
        setProducts((result.products || []).map((item) => mapApiProductToProduct(item)));
      } catch (err) {
        console.warn('Failed to load store catalog:', err);
        if (mounted) setProducts([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadShop();
    return () => {
      mounted = false;
    };
  }, [sellerId]);

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-[#1B5E20] transition-colors mb-5"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        {/* Store Header Card */}
        <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6 shadow-sm mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                <Store className="h-8 w-8" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-xl sm:text-2xl font-bold text-gray-900">
                  {store?.name || 'VedaCraft Store'}
                </h1>
                <span className="mt-1 inline-flex rounded bg-fuchsia-50 px-2.5 py-0.5 text-xs font-semibold text-fuchsia-700">
                  {t('productDetail.trustedSeller', 'Trusted seller')}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-8 border-t sm:border-t-0 pt-3 sm:pt-0 border-gray-100">
              <div>
                <div className="flex items-center gap-1 text-base font-bold text-gray-900">
                  {Number(store?.average_rating || 0).toFixed(1)}
                  <Star className="h-4 w-4 fill-blue-500 text-blue-500" />
                </div>
                <p className="text-xs text-gray-500">
                  {Number(store?.ratings_count || 0).toLocaleString('en-IN')} {t('productDetail.ratings', 'ratings')}
                </p>
              </div>
              <div>
                <p className="text-base font-bold text-gray-900">
                  {Number(store?.product_count ?? products.length).toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-gray-500">{t('productDetail.products', 'Products')}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Store Products */}
        <h2 className="text-lg font-bold text-gray-900 mb-4">
          {t('productDetail.products', 'Products')} ({products.length})
        </h2>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[...Array(4)].map((_, idx) => (
              <div key={idx} className="h-72 rounded-xl bg-white border border-gray-100 animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white py-14 px-6 text-center">
            <Package className="mx-auto h-10 w-10 text-gray-300 mb-3" />
            <p className="text-sm font-medium text-gray-600 mb-4">No products found in this shop.</p>
            <Link
              to="/"
              className="inline-block rounded-md bg-[#1B5E20] px-5 py-2 text-sm font-semibold text-white hover:bg-[#144718]"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
