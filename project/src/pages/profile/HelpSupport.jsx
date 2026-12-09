import { HelpCircle, ChevronDown, ChevronUp, ChevronRight, Package } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { getOrders } from '../../services/orderStorage';

const faqs = [
    {
        q: 'How can I track my order?',
        a: 'Once your order is shipped, you will receive a tracking link via SMS and email. You can also check the "My Orders" section in your profile.',
    },
    {
        q: 'What is the return policy?',
        a: 'We offer a 7-day return policy for most products. Items must be in their original condition and packaging. Visit the order details page to initiate a return.',
    },
    {
        q: 'How do I cancel an order?',
        a: 'Orders can be cancelled within 24 hours of placing them. Go to My Orders, select the order, and tap "Cancel Order".',
    },
    {
        q: 'Are the products on Vedacraft authentic?',
        a: 'Yes! All products are sourced directly from verified artisans and local farmers. We guarantee authenticity and quality.',
    },
];

function FaqItem({ q, a }) {
    const [open, setOpen] = useState(false);
    return (<div className="border border-gray-100 rounded-lg overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-3.5 text-left
                   hover:bg-gray-50 transition-colors">
        <span className="text-sm font-medium text-gray-800">{q}</span>
        {open ? <ChevronUp className="w-4 h-4 text-gray-400"/> : <ChevronDown className="w-4 h-4 text-gray-400"/>}
      </button>
      {open && (<div className="px-4 pb-4 text-sm text-gray-500 leading-relaxed border-t border-gray-50">
          <p className="pt-3">{a}</p>
        </div>)}
    </div>);
}

export default function HelpSupport() {
    const { t } = useTranslation();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [latestOrder, setLatestOrder] = useState(null);

    useEffect(() => {
        let active = true;
        getOrders(user?.id)
            .then((orders) => {
                if (active) setLatestOrder(orders[0] ?? null);
            })
            .catch((error) => console.error('Failed to load latest order for help:', error));
        return () => { active = false; };
    }, [user?.id]);

    const latestItem = latestOrder?.items?.[0];
    const latestOrderImage = latestItem?.image || latestItem?.image_url || latestItem?.imageUrl || '';
    const latestOrderName = latestItem?.name || latestItem?.product_name || latestItem?.title || latestOrder?.product || t('orders.title', 'My Order');
    const latestOrderDate = latestOrder?.status === 'Delivered' && latestOrder?.deliveredAt
        ? latestOrder.deliveredAt
        : latestOrder?.createdAt;
    const formattedOrderDate = latestOrderDate
        ? new Date(latestOrderDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
        : '';

    return (<div className="flex flex-col gap-4">
      <section className="overflow-hidden border-b border-gray-200 bg-white">
        <h2 className="px-5 pb-5 pt-4 text-xl font-semibold text-gray-900">
          {t('helpSupport.quickHelpOrders', 'Quick help with orders')}
        </h2>
        <h3 className="px-5 pb-3 text-lg font-medium text-gray-800">
          {t('helpSupport.lastOrder', 'Last Order')}
        </h3>
        {latestOrder ? (
          <button
            type="button"
            onClick={() => navigate(`/profile/help/orders/${encodeURIComponent(latestOrder.id)}`)}
            className="flex min-h-36 w-full items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#2d6a2d]/30"
          >
            <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-md border border-gray-100 bg-[#f7f7f3]">
              {latestOrderImage ? (
                <img src={latestOrderImage} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center"><Package className="h-6 w-6 text-[#2d6a2d]" /></div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              {typeof latestItem?.seller === 'string' && latestItem.seller && <span className="mb-2 inline-block rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">{latestItem.seller}</span>}
              <p className="line-clamp-2 text-base font-medium leading-6 text-gray-900">{latestOrderName}</p>
              <p className="mt-1 flex items-center gap-2 text-sm text-gray-500">
                <span className={`h-2.5 w-2.5 flex-shrink-0 rounded-full ring-4 ${latestOrder.status === 'Cancelled' ? 'bg-red-500 ring-red-100' : latestOrder.status === 'Delivered' ? 'bg-emerald-600 ring-emerald-100' : 'bg-amber-500 ring-amber-100'}`} />
                {latestOrder.status === 'Delivered' && formattedOrderDate
                  ? t('helpSupport.deliveredOn', { date: formattedOrderDate, defaultValue: `Delivered on ${formattedOrderDate}` })
                  : t(`orders.status.${latestOrder.status}`, latestOrder.status)}
              </p>
            </div>
            <ChevronRight className="h-6 w-6 flex-shrink-0 text-gray-500" />
          </button>
        ) : (
          <p className="px-5 py-6 text-sm text-gray-500">{t('orders.noOrdersYet', 'No orders yet')}</p>
        )}
        <button
          type="button"
          onClick={() => navigate('/profile/orders')}
          className="flex w-full items-center justify-between border-t border-gray-200 px-5 py-5 text-left text-base font-medium text-gray-800 transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#2d6a2d]/30"
        >
          {t('helpSupport.previousOrders', 'Previous Orders')}
          <ChevronRight className="h-6 w-6 text-gray-500" />
        </button>
      </section>

      {/* FAQ */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex items-center gap-2 mb-5">
          <HelpCircle className="w-5 h-5 text-[#2d6a2d]"/>
          <h3 className="text-base font-semibold text-gray-900">{t('helpSupport.faqTitle')}</h3>
        </div>
        <div className="flex flex-col gap-2">
          {faqs.map((faq, i) => (<FaqItem key={i} q={faq.q} a={faq.a}/>))}
        </div>
      </div>
    </div>);
}
