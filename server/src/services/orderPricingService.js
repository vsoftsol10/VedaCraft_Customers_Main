import { getProductDtosByIds } from './productService.js';

export const COD_FEE = 10;

/**
 * Resolve requested checkout items against authoritative catalog records and active offers.
 */
export const resolveOrderItems = async (items = []) => {
  const requestedItems = Array.isArray(items) ? items : [];
  const productsById = await getProductDtosByIds(requestedItems.map((item) => item?.id));
  return requestedItems.map((item) => {
    const product = productsById.get(String(item?.id));
    if (!product) return item;
    const activeOffer = product.active_offer || null;
    const basePrice = Number(product.selling_price ?? product.price ?? 0);
    const price = Number(Math.max(0, basePrice - Number(activeOffer?.discountAmount || 0)).toFixed(2));
    return {
      ...item,
      name: product.name,
      image: product.image,
      category: product.category,
      price,
      originalPrice: Number(product.mrp ?? basePrice),
      activeOffer,
      offer: activeOffer || product.offer,
    };
  });
};

export const calculateOrderTotal = (items = [], { includeCodFee = false } = {}) => {
  const itemsTotal = (Array.isArray(items) ? items : []).reduce(
    (sum, item) => sum + Number(item?.price || 0) * Number(item?.quantity || 0),
    0
  );
  return Number((itemsTotal + (includeCodFee ? COD_FEE : 0)).toFixed(2));
};

export const calculateItemCount = (items = [], fallback = 0) => {
  const count = (Array.isArray(items) ? items : []).reduce(
    (sum, item) => sum + Number(item?.quantity || 0),
    0
  );
  return count > 0 ? count : Number(fallback || 0);
};
