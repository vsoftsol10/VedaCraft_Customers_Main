import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Package } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { getOrderById } from '../../services/orderStorage';

const SUPPORT_EMAIL = 'vedaconnecttvl@gmail.com';

const issueQuestions = [
  'Can you deliver my order faster or on a specific date/time?',
  'Can I cancel my order?',
  'Can I return my order?',
  'Can you change my delivery address or mobile number?',
  'Where is my order?',
  "Why is my order status still not updated as 'delivered' when I have already received my order?",
];

function sellerNameOf(item, order) {
  const seller = item?.seller || item?.seller_name || item?.sellerName || item?.vendor || order?.seller || order?.seller_name;
  if (typeof seller === 'string') return seller;
  return seller?.business_name || seller?.store_name || seller?.name || seller?.full_name || '';
}

export default function OrderHelpPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedQuestion, setSelectedQuestion] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    getOrderById(orderId, user?.id)
      .then((result) => { if (active) setOrder(result); })
      .catch((error) => console.error('Failed to load order for help:', error))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [orderId, user?.id]);

  const item = order?.items?.[0];
  const productName = item?.name || item?.product_name || item?.title || order?.product || t('orders.title', 'My Order');
  const productId = item?.productId || item?.product_id || item?.id || item?.slug || '—';
  const seller = sellerNameOf(item, order) || 'Seller details unavailable';
  const image = item?.image || item?.image_url || item?.imageUrl || '';
  const deliveryDate = item?.estimatedDelivery || item?.estimated_delivery || order?.estimatedDelivery || order?.estimated_delivery;
  const deliveryText = useMemo(() => {
    if (deliveryDate) {
      const date = new Date(deliveryDate);
      if (!Number.isNaN(date.getTime())) return `Delivery by ${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    }
    return t(`orders.status.${order?.status}`, order?.status || 'Order placed');
  }, [deliveryDate, order?.status, t]);

  const sendQuestion = () => {
    if (!selectedQuestion) return;
    const subject = `Help with order ${order?.orderNumber || order?.id || orderId}`;
    const body = [
      `Order ID: ${order?.orderNumber || order?.id || orderId}`,
      `Product ID: ${productId}`,
      `Seller: ${seller}`,
      `Issue: ${selectedQuestion}`,
      '',
      message.trim() || 'Please help me with this order.',
    ].join('\n');
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  if (loading) return <div className="bg-white p-6 text-sm text-gray-500">{t('common.loading', 'Loading order…')}</div>;
  if (!order) return (
    <div className="bg-white p-6">
      <button type="button" onClick={() => navigate('/profile/help')} className="mb-5 flex items-center gap-2 text-sm text-gray-600"><ArrowLeft className="h-5 w-5" /> Help Centre</button>
      <p className="text-sm text-gray-600">{t('orders.itemDetailsUnavailable', 'Order details are unavailable.')}</p>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-7xl overflow-hidden bg-white text-[#383842] lg:rounded-2xl lg:border lg:border-gray-200 lg:shadow-sm">
      <div className="border-b border-gray-200 px-5 py-5 sm:px-8 lg:px-10">
        <button type="button" onClick={() => navigate('/profile/help')} aria-label="Back to Help & Support" className="flex items-center text-gray-600 hover:text-[#2d6a2d]">
          <ArrowLeft className="h-6 w-6" />
        </button>
      </div>

      <div className="lg:space-y-8 lg:p-10">
        <section className="lg:rounded-xl lg:border lg:border-gray-200 lg:bg-gray-50/60 lg:p-6">
          <h1 className="hidden pb-5 text-lg font-semibold text-gray-900 lg:block">Order details</h1>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-200 px-5 py-5 text-base sm:px-8 lg:px-0 lg:pt-0">
            <div><p className="text-sm text-gray-500">Order ID</p><strong className="mt-1 block break-all font-medium text-[#383842]">{order.orderNumber || order.id}</strong></div>
            <div className="text-right"><p className="text-sm text-gray-500">Sold to</p><strong className="mt-1 block font-medium text-[#383842]">{user?.name || 'Customer'}</strong></div>
          </div>
          <div className="border-b border-gray-200 px-5 py-4 text-base sm:px-8 lg:border-b-0 lg:px-0 lg:pb-2">
            <span className="text-sm text-gray-500">Supplier</span><strong className="ml-2 font-semibold">{seller}</strong>
          </div>

          <button type="button" onClick={() => navigate(`/profile/orders/${encodeURIComponent(order.id)}`)} className="flex w-full items-center gap-4 border-b-8 border-gray-50 px-5 py-6 text-left hover:bg-gray-50 sm:px-8 lg:rounded-lg lg:border lg:border-gray-200 lg:bg-white lg:p-4 lg:hover:border-gray-300">
            <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded border border-gray-200 bg-gray-50 lg:h-28 lg:w-28">
              {image ? <img src={image} alt={productName} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center"><Package className="h-7 w-7 text-gray-400" /></div>}
            </div>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-base font-medium leading-6">{productName}</p>
              <p className="mt-2 text-sm text-gray-500">Product ID: <span className="break-all">{productId}</span></p>
              <p className="mt-2 flex items-center gap-2 text-sm text-gray-500"><span className="h-2.5 w-2.5 rounded-full bg-emerald-600 ring-4 ring-emerald-50" />{deliveryText}</p>
            </div>
            <ChevronRight className="h-6 w-6 flex-shrink-0 text-gray-500" />
          </button>
        </section>

        <section className="lg:pt-1">
          <h1 className="px-5 pb-2 pt-7 text-xl font-semibold sm:px-8 sm:text-2xl lg:px-0 lg:pt-0 lg:pb-5 lg:text-xl">What issue are you facing?</h1>
          <div className="lg:grid lg:grid-cols-2 lg:gap-3">
            {issueQuestions.map((question) => (
              <button key={question} type="button" onClick={() => { setSelectedQuestion(question); setMessage(''); }} className={`flex min-h-[72px] w-full items-center justify-between gap-4 border-b border-gray-300 px-5 py-5 text-left text-base transition-colors hover:bg-gray-50 sm:px-8 sm:text-lg lg:min-h-24 lg:rounded-lg lg:border lg:px-5 lg:py-4 lg:text-sm ${selectedQuestion === question ? 'bg-green-50 text-[#245c2b] lg:border-[#2d6a2d]' : 'lg:border-gray-200 lg:bg-white'}`}>
                <span>{question}</span><ChevronRight className="h-6 w-6 flex-shrink-0 text-gray-500" />
              </button>
            ))}
          </div>
        </section>

        {selectedQuestion && (
          <section className="border-t-8 border-gray-50 p-5 lg:mt-0 lg:rounded-xl lg:border lg:border-gray-200 lg:bg-gray-50 lg:p-6">
            <h2 className="mb-3 text-base font-semibold">{selectedQuestion}</h2>
            <label htmlFor="help-question-message" className="mb-2 block text-sm text-gray-600">Add more details for support</label>
            <textarea id="help-question-message" value={message} onChange={(event) => setMessage(event.target.value)} rows={4} className="w-full resize-y rounded-md border border-gray-300 bg-white p-3 text-sm outline-none focus:border-[#2d6a2d] focus:ring-2 focus:ring-[#2d6a2d]/20" placeholder="Type your question here…" />
            <button type="button" onClick={sendQuestion} className="mt-3 w-full rounded-md bg-[#2d6a2d] px-4 py-3 text-sm font-semibold text-white hover:bg-[#245c2b]">Send question to support</button>
          </section>
        )}
      </div>
    </div>
  );
}
