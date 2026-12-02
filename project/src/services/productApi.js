const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    'https://vedacraft-customers-main.onrender.com/api/v1'
const toQueryString = (query = {}) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            params.set(key, String(value));
        }
    });
    const queryString = params.toString();
    return queryString ? `?${queryString}` : '';
};
// A location is optional: without one, no city/state is sent and the complete
// catalog remains visible.
const getSelectedLocationQuery = () => {
    if (typeof window === 'undefined') return {};
    try {
        const location = JSON.parse(localStorage.getItem('vc_selected_location') || 'null');
        if (!location || location.type === 'none') return {};
        const city = location.city || location.text?.split(' - ')[0]?.trim();
        return {
            ...(city && city !== 'Detecting...' && city !== 'Select location' && city !== 'India' ? { city } : {}),
            ...(location.state ? { state: location.state } : {}),
        };
    } catch {
        return {};
    }
};
const normalizeProduct = (product) => {
    const images = Array.isArray(product.images) ? product.images : [];
    const firstImage = product.image || images[0] || '';
    const specs = product.specifications || {};
    const sellingPrice = Number(product.selling_price ?? product.sellingPrice ?? product.price ?? 0);
    const mrp = Number(product.mrp ?? product.original_price ?? product.price ?? sellingPrice);
    const discountPrice = product.discount_price === null || product.discount_price === undefined
        ? null
        : Number(product.discount_price);
    return {
        ...product,
        images,
        image: firstImage,
        price: sellingPrice,
        sellingPrice,
        mrp,
        originalPrice: mrp,
        discountPrice: Number.isFinite(discountPrice) ? discountPrice : null,
        activeOffer: product.active_offer ?? product.activeOffer ?? null,
        rating: Number(product.rating || 0),
        total_reviews: Number(product.total_reviews || 0),
        specifications: specs,
        section: specs.section || undefined,
        mainCategory: specs.mainCategory || product.category,
    };
};
const request = async (path) => {
    const response = await fetch(`${API_BASE_URL}${path}`);
    const payload = await response.json();
    if (!response.ok || !payload.success) {
        throw new Error(payload.message || 'Failed to fetch products');
    }
    return payload;
};
export const getProducts = async (query) => {
    const payload = await request(`/products${toQueryString({ ...getSelectedLocationQuery(), ...query })}`);
    return {
        products: payload.data.map(normalizeProduct),
        meta: payload.meta,
    };
};
/**
 * Fetch a single product by its numeric database ID.
 * Calls: GET /products/:id  (backend detects numeric and queries by id column)
 */
export const getProductById = async (id) => {
    const payload = await request(`/products/${id}`);
    return normalizeProduct(payload.data);
};
/**
 * Fetch a single product by its URL slug.
 * Calls: GET /products/:slug  (backend detects non-numeric and queries by slug column)
 *
 * NOTE: The backend exposes a single route GET /products/:id which internally
 * resolves by numeric ID or slug (see server/src/services/productService.js:
 * getProductByIdOrSlug). A dedicated GET /products/slug/:slug endpoint would
 * be the ideal long-term solution to separate these concerns at the routing
 * level. Document this as a backend TODO.
 */
export const getProductBySlug = async (slug) => {
    const payload = await request(`/products/${encodeURIComponent(slug)}`);
    return normalizeProduct(payload.data);
};
export const getProductsByCategory = async (category, query) => {
    const payload = await request(`/products/category/${encodeURIComponent(category)}${toQueryString({ ...getSelectedLocationQuery(), ...query })}`);
    return {
        products: payload.data.map(normalizeProduct),
        meta: payload.meta,
    };
};
export const searchProducts = async (query, options) => {
    return getProducts({ ...options, search: query });
};
export const getProductDetails = async (idOrSlug) => {
    const payload = await request(`/products/${encodeURIComponent(idOrSlug)}/details`);
    return payload.data;
};
export const getProductReviews = async (id) => {
    const payload = await request(`/products/${encodeURIComponent(id)}/reviews`);
    return Array.isArray(payload.data) ? payload.data : [];
};
export const getProductStore = async (id) => {
    const payload = await request(`/products/${encodeURIComponent(id)}/store`);
    return payload.data || null;
};
export const getStoreCatalog = async (sellerId) => {
    const payload = await request(`/products/store/${encodeURIComponent(sellerId)}`);
    const data = payload.data || {};
    return {
        store: data.store || null,
        products: Array.isArray(data.products) ? data.products.map(normalizeProduct) : [],
    };
};
