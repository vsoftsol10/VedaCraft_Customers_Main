import { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    Home,
    MapPin,
    Plus,
    MoreVertical,
    Pencil,
    Trash2,
    ArrowLeft,
    Banknote,
    Smartphone,
    CreditCard,
    Landmark,
    CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTranslation } from 'react-i18next';
import AddAddressDrawer from '../components/Checkout/AddAddressDrawer';
import { supabase } from '../lib/supabase';
import { checkDeliveryState } from '../services/deliveryApi';
import { getProductPricing } from '../utils/pricing';

const COD_FEE = 10;

const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    'https://vedacraft-customers-main.onrender.com/api/v1';

const PAYMENT_METHODS = [
    {
        id: 'cod',
        label: 'Cash On Delivery',
        description: 'For this option, there is a fee of ₹10.You can Pay online to avoid this',
        icon: Banknote,
    },
    {
        id: 'upi',
        label: 'UPI (Pay via any App)',
        description: 'Pay instantly using Google Pay, PhonePe, Paytm, or any UPI app.',
        icon: Smartphone,
    },
    {
        id: 'netbanking',
        label: 'Net Banking',
        description: 'Pay securely through your bank account using Net Banking.',
        icon: CreditCard,
    },
    {
        id: 'card',
        label: 'Credit/Debit Card',
        description: 'Pay securely using Visa, Mastercard, RuPay, or Maestro cards.',
        icon: Landmark,
    },
];

const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(Number.isFinite(Number(amount)) ? Math.round(Number(amount)) : 0);

function loadScript(src) {
    return new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });
}

export default function CheckoutPage() {
    const { t } = useTranslation();
    const location = useLocation();
    const navigate = useNavigate();
    const { items, clearCart } = useCart();
    const {
        user,
        addresses,
        addAddress,
        updateAddress,
        deleteAddress,
        selectedLocation,
        updateLocation,
    } = useAuth();

    const buyNowItem = location.state?.buyNowItem ?? null;
    const isBuyNow = !!buyNowItem;
    const checkoutItems = isBuyNow ? [buyNowItem] : items;

    // Prioritize regularly used / default address first
    const orderedAddresses = useMemo(() => {
        if (!addresses || addresses.length === 0) return [];
        const preferredId =
            selectedLocation?.type === 'address'
                ? selectedLocation.value
                : addresses.find((a) => a.is_default)?.id || addresses[0]?.id;
        return [...addresses].sort((a, b) => {
            if (a.id === preferredId) return -1;
            if (b.id === preferredId) return 1;
            if (a.is_default && !b.is_default) return -1;
            if (!a.is_default && b.is_default) return 1;
            return 0;
        });
    }, [addresses, selectedLocation]);

    const [view, setView] = useState(() => (addresses.length > 0 ? 'summary' : 'address')); // 'summary' | 'address' | 'payment'
    const hasInitializedSummaryView = useRef(addresses.length > 0);
    const [selectedAddressId, setSelectedAddressId] = useState(() => {
        if (selectedLocation?.type === 'address') {
            return selectedLocation.value;
        }
        return addresses.find((a) => a.is_default)?.id || (addresses.length > 0 ? addresses[0].id : '');
    });
    const [selectedPayment, setSelectedPayment] = useState('cod');
    const [cardNumber, setCardNumber] = useState('');
    const [expiryDate, setExpiryDate] = useState('');
    const [cvv, setCvv] = useState('');
    const [isAddressDrawerOpen, setIsAddressDrawerOpen] = useState(false);
    const [editingAddress, setEditingAddress] = useState(null);
    const [openMenuId, setOpenMenuId] = useState(null);
    const [isPlacingOrder, setIsPlacingOrder] = useState(false);
    const [orderPlaced, setOrderPlaced] = useState(false);
    const [deliveryInfo, setDeliveryInfo] = useState(null);

    useEffect(() => {
        if (!hasInitializedSummaryView.current && addresses.length > 0) {
            hasInitializedSummaryView.current = true;
            setView('summary');
        }
    }, [addresses.length]);

    useEffect(() => {
        if (orderedAddresses.length > 0 && !orderedAddresses.find((a) => a.id === selectedAddressId)) {
            setSelectedAddressId(orderedAddresses[0].id);
        }
    }, [orderedAddresses, selectedAddressId]);

    const selectedAddress = orderedAddresses.find((a) => a.id === selectedAddressId) || orderedAddresses[0];
    const deliverToText = selectedAddress
        ? `${selectedAddress.city} - ${selectedAddress.pincode}`
        : selectedLocation?.text || 'Tirunelveli - 627002';

    useEffect(() => {
        let active = true;
        if (selectedAddress?.state) {
            checkDeliveryState(selectedAddress.state).then((info) => {
                if (active) {
                    setDeliveryInfo(info);
                }
            });
        } else {
            setDeliveryInfo(null);
        }
        return () => {
            active = false;
        };
    }, [selectedAddress?.state]);

    const isDeliveryBlocked = Boolean(deliveryInfo && deliveryInfo.is_active === false);
    const hasOutOfStockItem = checkoutItems.some((item) => item.stock !== undefined && Number(item.stock) <= 0);

    const deliveryDate = useMemo(() => {
        const d = new Date();
        d.setDate(d.getDate() + 5);
        return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    }, []);

    const totalItems = checkoutItems.reduce((acc, item) => acc + (item.quantity || 1), 0);
    const bagTotal = checkoutItems.reduce((acc, item) => acc + getProductPricing(item).mrp * (item.quantity || 1), 0);
    const discount = checkoutItems.reduce((acc, item) => acc + getProductPricing(item).discountAmount * (item.quantity || 1), 0);
    const subtotal = checkoutItems.reduce((acc, item) => acc + getProductPricing(item).salePrice * (item.quantity || 1), 0);
    const codFee = selectedPayment === 'cod' ? COD_FEE : 0;
    const youPay = subtotal + codFee;

    const handleOpenAddAddress = () => {
        setEditingAddress(null);
        setIsAddressDrawerOpen(true);
    };

    const handleOpenEditAddress = (address) => {
        setOpenMenuId(null);
        setEditingAddress(address);
        setIsAddressDrawerOpen(true);
    };

    const handleCloseAddressDrawer = () => {
        setIsAddressDrawerOpen(false);
        setEditingAddress(null);
    };

    const handleSaveAddress = async (newAddress) => {
        try {
            if (editingAddress) {
                const updated = {
                    ...newAddress,
                    id: editingAddress.id,
                    is_default: editingAddress.is_default,
                };
                await updateAddress(updated);
                setSelectedAddressId(updated.id);
                updateLocation({
                    type: 'address',
                    value: updated.id,
                    text: `${updated.city} - ${updated.pincode}`,
                });
                handleCloseAddressDrawer();
                return;
            }
            const { id, ...addressDataToSave } = newAddress;
            const created = await addAddress(addressDataToSave);
            updateLocation({
                type: 'address',
                value: created.id,
                text: `${created.city} - ${created.pincode}`,
            });
            setSelectedAddressId(created.id);
            handleCloseAddressDrawer();
            setView('summary');
        } catch (e) {
            console.error('Failed to save address', e);
        }
    };

    const handleDeleteAddress = async (id) => {
        setOpenMenuId(null);
        try {
            await deleteAddress(id);
            if (selectedAddressId === id) {
                const nextAddress = addresses.find((address) => address.id !== id);
                if (nextAddress) {
                    setSelectedAddressId(nextAddress.id);
                    updateLocation({
                        type: 'address',
                        value: nextAddress.id,
                        text: `${nextAddress.city} - ${nextAddress.pincode}`,
                    });
                } else {
                    setSelectedAddressId('');
                    updateLocation({ type: 'pincode', value: '627002', text: 'Tirunelveli - 627002' });
                }
            }
        } catch (e) {
            console.error('Failed to delete address', e);
        }
    };

    const handleSelectAddress = (addr) => {
        setSelectedAddressId(addr.id);
        updateLocation({
            type: 'address',
            value: addr.id,
            text: `${addr.city} - ${addr.pincode}`,
        });
        setView('summary');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const finalizeOrder = async (token, total, itemCount, firstProduct, razorpayDetails) => {
        const payload = {
            items: checkoutItems,
            address: selectedAddress,
            paymentMethod: selectedPayment,
            total,
            itemCount,
            product:
                checkoutItems.length > 1
                    ? `${firstProduct} + ${checkoutItems.length - 1} more`
                    : firstProduct,
            ...razorpayDetails,
        };
        const url = razorpayDetails
            ? `${API_BASE_URL}/payment/verify`
            : `${API_BASE_URL}/orders`;
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(payload),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success) {
            alert(result.message || t('checkout.placeOrderFailed', 'Failed to place order'));
            return;
        }
        if (!isBuyNow) {
            clearCart();
        }
        setOrderPlaced(true);
    };

    const handlePlaceOrder = async () => {
        if (checkoutItems.length === 0) {
            alert(t('checkout.noItems', 'No items in checkout.'));
            return;
        }
        if (hasOutOfStockItem) {
            alert(t('checkout.outOfStock', 'Out of stock products cannot be purchased.'));
            return;
        }
        if (!selectedAddress) {
            setView('address');
            return;
        }
        if (isDeliveryBlocked) {
            alert(t('checkout.deliveryUnavailable', `Delivery is currently unavailable in ${selectedAddress.state}. Please choose another address.`));
            return;
        }
        setIsPlacingOrder(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            const token = session?.access_token;
            if (!token) {
                alert(t('checkout.loginAgain', 'Please login again to place your order.'));
                return;
            }
            const firstProduct = checkoutItems[0]?.name || 'Vedha Craft Order';

            if (selectedPayment !== 'cod') {
                const res = await fetch(`${API_BASE_URL}/payment/create-order`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ amount: youPay }),
                });
                const data = await res.json();
                if (!data.success) {
                    alert(t('checkout.paymentInitiateFailed', 'Could not initiate payment.'));
                    return;
                }
                const isLoaded = await loadScript('https://checkout.razorpay.com/v1/checkout.js');
                if (!isLoaded) {
                    alert(t('checkout.razorpayLoadFailed', 'Payment gateway failed to load.'));
                    return;
                }
                const options = {
                    key: data.data.key_id || 'rzp_test_your_key_id',
                    amount: data.data.amount,
                    currency: data.data.currency,
                    name: 'VedaCraft',
                    description: t('checkout.paymentDescription', 'Order Payment'),
                    order_id: data.data.id,
                    handler: async function (response) {
                        await finalizeOrder(token, youPay, totalItems, firstProduct, {
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_signature: response.razorpay_signature,
                        });
                    },
                    prefill: {
                        name: user?.user_metadata?.full_name || user?.email?.split('@')[0] || '',
                        email: user?.email || '',
                        contact: selectedAddress?.phoneNumber || '',
                    },
                    theme: { color: '#16a34a' },
                };
                const paymentObject = new window.Razorpay(options);
                paymentObject.on('payment.failed', function (response) {
                    alert(t('checkout.paymentFailed', { message: response.error.description }));
                });
                paymentObject.open();
                return;
            }

            await finalizeOrder(token, youPay, totalItems, firstProduct);
        } catch (err) {
            console.error('Order placement failed:', err);
            alert(t('checkout.paymentStartFailed', 'Could not complete order. Please try again.'));
        } finally {
            setIsPlacingOrder(false);
        }
    };

    if (orderPlaced) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center py-16">
                <div className="text-center max-w-md mx-auto px-4">
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
                        <CheckCircle2 className="w-12 h-12 text-green-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">
                        {t('checkout.orderPlaced', 'Order Placed!')}
                    </h2>
                    <p className="text-gray-500 mb-8">
                        {t('checkout.orderPlacedDesc', 'Thank you for shopping with VedaCraft.')}
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <Link
                            to="/profile/orders"
                            className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded font-semibold transition-colors shadow-md shadow-green-200"
                        >
                            {t('checkout.viewOrders', 'View Orders')}
                        </Link>
                        <Link
                            to="/"
                            className="border border-gray-300 text-gray-700 px-8 py-3 rounded font-semibold hover:bg-gray-50 transition-colors"
                        >
                            {t('checkout.continueShopping', 'Continue Shopping')}
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const activeMethod = PAYMENT_METHODS.find((m) => m.id === selectedPayment) || PAYMENT_METHODS[0];
    const ActiveMethodIcon = activeMethod.icon;

    if (view === 'payment') {
        return (
            <div className="min-h-screen bg-white py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    {/* Back + Payment Header */}
                    <button
                        type="button"
                        onClick={() => setView(selectedAddress ? 'summary' : 'address')}
                        className="inline-flex items-center gap-2 text-base font-bold text-gray-900 hover:text-green-700 transition-colors mb-6"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Payment
                    </button>

                    {isDeliveryBlocked && (
                        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700">
                            Delivery is currently unavailable in {selectedAddress?.state}. Please{' '}
                            <button
                                type="button"
                                onClick={() => setView('address')}
                                className="font-semibold underline hover:text-red-800"
                            >
                                choose another address
                            </button>
                            .
                        </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                        {/* Left Column: Choose a Payment Method */}
                        <div className="lg:col-span-4">
                            <h2 className="text-sm font-medium text-gray-900 mb-3">
                                Choose a Payment Method
                            </h2>
                            <div className="space-y-2.5">
                                {PAYMENT_METHODS.map((method) => {
                                    const Icon = method.icon;
                                    const isSelected = selectedPayment === method.id;
                                    return (
                                        <button
                                            key={method.id}
                                            type="button"
                                            onClick={() => setSelectedPayment(method.id)}
                                            className={`w-full flex items-center justify-between px-4 py-3.5 rounded-md border text-left transition-colors ${
                                                isSelected
                                                    ? 'border-[#65A30D] bg-white'
                                                    : 'border-gray-100 bg-[#FAFAFA] hover:border-gray-200'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <Icon className={`w-5 h-5 ${isSelected ? 'text-gray-900' : 'text-gray-700'}`} />
                                                <span
                                                    className={`text-sm ${
                                                        isSelected
                                                            ? 'text-[#4E9F3D] font-semibold'
                                                            : 'text-gray-800 font-normal'
                                                    }`}
                                                >
                                                    {method.label}
                                                </span>
                                            </div>
                                            <span
                                                className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                                    isSelected ? 'border-[#4E9F3D]' : 'border-gray-400'
                                                }`}
                                            >
                                                <span
                                                    className={`w-2 h-2 rounded-full ${
                                                        isSelected ? 'bg-[#4E9F3D]' : 'bg-gray-400/40'
                                                    }`}
                                                />
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Middle Column: Active Payment Box */}
                        <div className="lg:col-span-4 lg:mt-8">
                            {selectedPayment === 'card' ? (
                                <div className="bg-white border border-gray-200 rounded-lg p-4">
                                    <h3 className="text-sm font-bold text-gray-900 mb-3">
                                        Enter Card details
                                    </h3>

                                    <div className="mb-3">
                                        <label className="block text-xs text-gray-800 mb-1.5">
                                            Card number
                                        </label>
                                        <div className="flex items-center border border-gray-300 rounded-md px-3 py-2.5 bg-white focus-within:border-green-600">
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                maxLength={19}
                                                value={cardNumber}
                                                onChange={(e) => {
                                                    const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
                                                    setCardNumber(digits.replace(/(.{4})/g, '$1 ').trim());
                                                }}
                                                placeholder="XXXX XXXX XXXX XXXX"
                                                className="w-full text-xs text-gray-800 placeholder-gray-400 focus:outline-none bg-transparent"
                                            />
                                            <CreditCard className="w-5 h-5 text-gray-700 flex-shrink-0 ml-2" />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3 mb-4">
                                        <div>
                                            <label className="block text-xs text-gray-800 mb-1.5">
                                                Expiry date
                                            </label>
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                maxLength={7}
                                                value={expiryDate}
                                                onChange={(e) => {
                                                    const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                                                    setExpiryDate(digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits);
                                                }}
                                                placeholder="MM / YY"
                                                className="w-full border border-gray-300 rounded-md px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-green-600"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs text-gray-800 mb-1.5">
                                                CVV
                                            </label>
                                            <input
                                                type="password"
                                                inputMode="numeric"
                                                maxLength={4}
                                                value={cvv}
                                                onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                                placeholder="123"
                                                className="w-full border border-gray-300 rounded-md px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-green-600"
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        disabled={isPlacingOrder || isDeliveryBlocked || hasOutOfStockItem}
                                        onClick={handlePlaceOrder}
                                        className="w-full bg-[#F7C61F] hover:bg-[#E5B515] text-gray-900 font-semibold py-2.5 rounded-md text-xs sm:text-sm transition-colors disabled:opacity-60"
                                    >
                                        {isPlacingOrder ? 'Processing...' : `Pay ${formatCurrency(youPay)}`}
                                    </button>
                                </div>
                            ) : (
                                <div className="bg-white border border-gray-200 rounded-lg p-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2.5">
                                            <ActiveMethodIcon className="w-4 h-4 text-gray-800" />
                                            <span className="text-sm font-semibold text-gray-900">
                                                {activeMethod.label}
                                            </span>
                                        </div>
                                        <span className="w-4 h-4 rounded-full border border-[#4E9F3D] flex items-center justify-center">
                                            <span className="w-2 h-2 rounded-full bg-[#4E9F3D]" />
                                        </span>
                                    </div>

                                    <p className="text-[11px] text-gray-600 leading-relaxed mb-4">
                                        {activeMethod.description}
                                    </p>

                                    <button
                                        type="button"
                                        disabled={isPlacingOrder || isDeliveryBlocked || hasOutOfStockItem}
                                        onClick={handlePlaceOrder}
                                        className="w-full bg-[#F7C61F] hover:bg-[#E5B515] text-gray-900 font-semibold py-2.5 rounded-md text-xs sm:text-sm transition-colors disabled:opacity-60"
                                    >
                                        {isPlacingOrder
                                            ? 'Placing Order...'
                                            : selectedPayment === 'cod'
                                            ? `Place Order (${formatCurrency(youPay)})`
                                            : `Pay ${formatCurrency(youPay)}`}
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Right Column: Price Summary */}
                        <div className="lg:col-span-4 lg:mt-8">
                            <div className="bg-white border border-gray-200 rounded-xl p-4">
                                <h3 className="text-base font-bold text-gray-900 mb-0.5">
                                    {t('cart.priceSummary', 'Price Summary')}
                                </h3>
                                <p className="text-[11px] text-gray-500 mb-4">
                                    {t('cart.inclusiveTaxes', 'Prices are inclusive of all taxes')}
                                </p>

                                <div className="flex flex-col gap-3 text-xs sm:text-sm text-gray-800">
                                    <div className="flex justify-between">
                                        <span>
                                            {t('cart.bagTotal', 'Bag Total')} ( {totalItems} {t('cart.items', 'items')} )
                                        </span>
                                        <span className="font-semibold">{formatCurrency(bagTotal)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>{t('cart.discount', 'Discount on MRP')}</span>
                                        <span className="font-semibold">-{formatCurrency(discount)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>{t('cart.subTotal', 'Sub Total')}</span>
                                        <span className="font-semibold">{formatCurrency(subtotal)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>{t('cart.convenience', 'Convenience Charges')}</span>
                                        <span className="text-green-700 font-medium">{t('cart.free', 'Free')}</span>
                                    </div>
                                    {codFee > 0 && (
                                        <div className="flex justify-between">
                                            <span>Cash on Delivery Fee</span>
                                            <span className="font-semibold">{formatCurrency(codFee)}</span>
                                        </div>
                                    )}
                                    <div className="pt-2 flex justify-between items-center">
                                        <span className="text-base font-bold text-gray-900">
                                            {t('cart.youPay', 'You Pay')}
                                        </span>
                                        <span className="text-base font-bold text-gray-900">
                                            {formatCurrency(youPay)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (view === 'summary' && selectedAddress) {
        return (
            <div className="min-h-screen bg-gray-50/50 py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
                <div className="max-w-3xl mx-auto">
                    {/* Top Back Header */}
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="inline-flex items-center gap-2.5 text-lg font-bold text-gray-900 hover:text-[#2E7D32] transition-colors mb-5"
                    >
                        <ArrowLeft className="w-5 h-5" />
                        Address
                    </button>

                    {/* Selected Address Card */}
                    <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-sm">
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="text-sm sm:text-base font-bold text-gray-900">
                                {selectedAddress.fullName}
                            </h2>
                            <span className="px-2.5 py-0.5 rounded bg-[#F1F8E9] text-[#2E7D32] text-[11px] font-semibold">
                                {selectedAddress.addressType || 'Home'}
                            </span>
                        </div>

                        <p className="text-xs sm:text-sm text-gray-600 mt-1.5 leading-relaxed">
                            {selectedAddress.address}
                            {selectedAddress.landmark ? `, ${selectedAddress.landmark}` : ''}, {selectedAddress.city}, {selectedAddress.state}, {selectedAddress.pincode}
                        </p>
                        <p className="text-xs sm:text-sm font-semibold text-gray-900 mt-1">
                            {selectedAddress.phoneNumber}
                        </p>

                        <div className="border-t border-gray-100 mt-4 pt-3 flex items-center justify-end gap-6">
                            <button
                                type="button"
                                onClick={() => setView('address')}
                                className="text-xs font-bold text-[#2E7D32] hover:text-[#1B5E20] tracking-wide uppercase transition-colors"
                            >
                                EDIT/CHANGE ({orderedAddresses.length})
                            </button>
                            <button
                                type="button"
                                onClick={handleOpenAddAddress}
                                className="text-xs font-bold text-[#2E7D32] hover:text-[#1B5E20] tracking-wide uppercase transition-colors"
                            >
                                ADD NEW ADDRESS
                            </button>
                        </div>
                    </div>

                    {/* Delivery Date & Items Strip */}
                    {checkoutItems.length > 0 && (
                        <div className="mt-4 bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                            <div className="bg-[#F6F9F3] px-4 py-2.5 flex items-center justify-between border-b border-gray-100">
                                <p className="text-xs sm:text-sm font-medium text-gray-800">
                                    Order by 4 PM, Get Delivery by :{' '}
                                    <span className="text-[#2E7D32] font-semibold">{deliveryDate}</span>
                                </p>
                                <span className="text-xs text-gray-500 font-medium">
                                    Item({totalItems})
                                </span>
                            </div>

                            <div className="divide-y divide-gray-100">
                                {checkoutItems.map((item, idx) => (
                                    <div key={item.id || idx} className="flex items-center gap-3.5 p-3.5">
                                        <img
                                            src={item.image}
                                            alt={item.name}
                                            className="w-12 h-12 rounded-md object-cover border border-gray-100 flex-shrink-0"
                                        />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs sm:text-sm text-gray-800 font-medium line-clamp-2">
                                                {t(`productsData.${item.name}`, item.name)}
                                            </p>
                                            <p className="text-[11px] text-gray-500 mt-0.5">
                                                Qty: {item.quantity || 1}
                                            </p>
                                        </div>
                                        <span className="text-xs sm:text-sm font-bold text-gray-900 whitespace-nowrap">
                                            {formatCurrency(getProductPricing(item).salePrice * (item.quantity || 1))}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Price Details */}
                    <div className="mt-4 bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-sm">
                        <h3 className="text-sm sm:text-base font-bold text-gray-900 mb-3">
                            Price Details
                        </h3>

                        <div className="space-y-2.5 text-xs sm:text-sm text-gray-700">
                            <div className="flex justify-between">
                                <span>Order Total</span>
                                <span className="font-semibold text-gray-900">{formatCurrency(bagTotal)}</span>
                            </div>
                            {discount > 0 && (
                                <div className="flex justify-between">
                                    <span>Discount on MRP</span>
                                    <span className="font-semibold text-[#2E7D32]">-{formatCurrency(discount)}</span>
                                </div>
                            )}
                            <div className="flex justify-between">
                                <span>Shipping &amp; other charges</span>
                                <span className="font-semibold text-[#2E7D32]">Free</span>
                            </div>
                        </div>

                        <div className="border-t border-dashed border-gray-200 my-3.5" />

                        <div className="flex justify-between items-center text-sm sm:text-base font-bold text-gray-900">
                            <span>Total</span>
                            <span>{formatCurrency(subtotal)}</span>
                        </div>
                    </div>

                    {isDeliveryBlocked && (
                        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700">
                            Delivery is currently unavailable in {selectedAddress?.state}. Please choose another address.
                        </div>
                    )}

                    {/* Ship to this Address CTA */}
                    <div className="mt-5">
                        <button
                            type="button"
                            disabled={isDeliveryBlocked || hasOutOfStockItem || checkoutItems.length === 0}
                            onClick={() => {
                                setView('payment');
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="w-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-semibold py-3.5 rounded-lg text-sm tracking-wide uppercase transition-colors shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            SHIP TO THIS ADDRESS
                        </button>
                    </div>
                </div>

                {/* Add / Edit Address Drawer */}
                <AddAddressDrawer
                    isOpen={isAddressDrawerOpen}
                    onClose={handleCloseAddressDrawer}
                    onSave={handleSaveAddress}
                    initialAddress={editingAddress}
                />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-5xl mx-auto">
                {selectedAddress && (
                    <button
                        type="button"
                        onClick={() => setView('summary')}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-gray-800 hover:text-[#2E7D32] transition-colors mb-4"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Order Summary
                    </button>
                )}
                <div className="bg-white border border-gray-200 rounded-md overflow-visible">
                    {/* Top Deliver To Header */}
                    <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-200">
                        <p className="text-xs sm:text-sm text-gray-800">
                            Deliver to: <span className="font-medium text-gray-900">{deliverToText}</span>
                        </p>
                        <button
                            type="button"
                            onClick={handleOpenAddAddress}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#2E7D32] bg-[#F1F8E9] border border-[#65A30D] rounded-[4px] hover:bg-[#E4F2D3] transition-colors"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            Add Address
                        </button>
                    </div>

                    {/* Saved Addresses List */}
                    {orderedAddresses.length === 0 ? (
                        <div className="py-12 px-5 text-center">
                            <p className="text-sm text-gray-500 mb-3">No saved addresses yet.</p>
                            <button
                                type="button"
                                onClick={handleOpenAddAddress}
                                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#2E7D32] bg-[#F1F8E9] border border-[#65A30D] rounded-[4px] hover:bg-[#E4F2D3] transition-colors"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                Add Address
                            </button>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-200">
                            {orderedAddresses.map((addr) => {
                                const isSelected = selectedAddressId === addr.id;
                                const isHome = String(addr.addressType || '').toLowerCase() === 'home';

                                return (
                                    <div
                                        key={addr.id}
                                        onClick={() => handleSelectAddress(addr)}
                                        className={`flex items-start gap-4 px-5 py-4 cursor-pointer transition-colors relative ${
                                            isSelected ? 'bg-[#FAFDF7]' : 'bg-white hover:bg-gray-50/60'
                                        }`}
                                    >
                                        {/* Left Icon Box */}
                                        <div className="w-10 h-10 rounded-md bg-[#E1F3D2] flex items-center justify-center flex-shrink-0 mt-1">
                                            {isHome ? (
                                                <Home className="w-5 h-5 text-[#4E9F3D]" />
                                            ) : (
                                                <MapPin className="w-5 h-5 text-[#4E9F3D]" />
                                            )}
                                        </div>

                                        {/* Address Details */}
                                        <div className="flex-1 min-w-0 pr-8">
                                            <p className="text-xs font-semibold text-gray-800">
                                                {addr.addressType || 'Other'}
                                            </p>
                                            <p className="text-sm font-bold text-gray-900 mt-0.5">
                                                {addr.fullName}
                                            </p>
                                            <p className="text-xs text-gray-700 mt-0.5 leading-relaxed">
                                                {addr.address}
                                                {addr.landmark ? `, ${addr.landmark}` : ''}, {addr.city}, {addr.state} - {addr.pincode}
                                            </p>
                                            <p className="text-xs text-gray-700 mt-0.5">
                                                {addr.phoneNumber}
                                            </p>
                                        </div>

                                        {/* Three-dot Menu */}
                                        <div
                                            className="relative flex-shrink-0"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => setOpenMenuId((prev) => (prev === addr.id ? null : addr.id))}
                                                className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition-colors"
                                                aria-label="Address options"
                                            >
                                                <MoreVertical className="w-4 h-4" />
                                            </button>

                                            {openMenuId === addr.id && (
                                                <div className="absolute right-0 mt-1 w-32 bg-white border border-gray-200 rounded-md shadow-lg py-1 z-20">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenEditAddress(addr)}
                                                        className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50"
                                                    >
                                                        <Pencil className="w-3.5 h-3.5" />
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteAddress(addr.id)}
                                                        className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                        Delete
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Add / Edit Address Drawer */}
            <AddAddressDrawer
                isOpen={isAddressDrawerOpen}
                onClose={handleCloseAddressDrawer}
                onSave={handleSaveAddress}
                initialAddress={editingAddress}
            />
        </div>
    );
}
