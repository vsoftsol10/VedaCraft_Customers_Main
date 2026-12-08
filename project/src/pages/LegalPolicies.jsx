import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';

const POLICY_TYPES = [
  'terms_conditions',
  'privacy_policy',
  'cancellation_refund',
  'shipping_policy',
];

export default function LegalPolicies() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const requestedPolicy = searchParams.get('policy');
  const initialPolicy = POLICY_TYPES.includes(requestedPolicy)
    ? requestedPolicy
    : 'terms_conditions';
  const [activeType, setActiveType] = useState(initialPolicy);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (POLICY_TYPES.includes(requestedPolicy)) {
      setActiveType(requestedPolicy);
    }
  }, [requestedPolicy]);

  useEffect(() => {
    let cancelled = false;

    const fetchPolicy = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('legal_policies')
        .select('id, section_order, section_title, section_body')
        .eq('policy_type', activeType)
        .order('section_order', { ascending: true });

      if (!cancelled) {
        if (error) {
          console.error('Failed to load policy:', error);
          setSections([]);
        } else {
          setSections(data || []);
        }
        setLoading(false);
      }
    };

    fetchPolicy();
    return () => {
      cancelled = true;
    };
  }, [activeType]);

  return (
    <div className="w-full px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
      <div className="max-w-5xl mx-auto">
        {/* Content */}
        <main className="min-h-[320px] rounded-lg border border-gray-300 bg-white px-4 py-4">
          <h1 className="mb-4 text-lg font-bold text-gray-950">
            {t(`legal.pageTitles.${activeType}`)}
          </h1>

          {loading ? (
            <p className="text-xs text-gray-400">{t('legal.loading')}</p>
          ) : sections.length === 0 ? (
            <p className="text-xs text-gray-400">{t('legal.noContent')}</p>
          ) : (
            <div className="divide-y divide-gray-200">
              {sections.map((s) => (
                <section key={s.id} className="py-3.5 first:pt-0">
                  <h2 className="mb-1.5 text-sm font-bold text-gray-950">
                    {s.section_order}. {s.section_title}
                  </h2>
                  <p className="text-xs leading-relaxed text-gray-600">{s.section_body}</p>
                </section>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
