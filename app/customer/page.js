'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase, CATEGORY_AR, formatYER } from '../../lib/supabase';
import TabBar from '../../components/TabBar';

export default function CustomerHome() {
  const router = useRouter();
  const [stores, setStores] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.replace('/login');
      const { data } = await supabase.from('stores').select('*').eq('status', 'approved').order('name_ar');
      setStores(data || []);
      setLoading(false);
    })();
  }, [router]);

  const shown = filter === 'all' ? stores : stores.filter((s) => s.category === filter);

  return (
    <div className="wrap">
      <div className="header">
        <small>توصيل إلى</small>
        <h1>رداع</h1>
      </div>
      <div className="chips">
        <button className={`chip ${filter === 'all' ? 'on' : ''}`} onClick={() => setFilter('all')}>الكل</button>
        {Object.entries(CATEGORY_AR).map(([v, label]) => (
          <button key={v} className={`chip ${filter === v ? 'on' : ''}`} onClick={() => setFilter(v)}>{label}</button>
        ))}
      </div>

      {loading && <p className="muted" style={{ padding: 20 }}>جارٍ التحميل...</p>}
      {!loading && shown.length === 0 && <p className="muted" style={{ padding: 20 }}>لا توجد متاجر متاحة الآن.</p>}

      {shown.map((s) => (
        <Link key={s.id} href={`/customer/store/${s.id}`} className="card" style={{ display: 'block' }}>
          <div className="row">
            <div>
              <div style={{ fontWeight: 800, fontSize: 16 }}>{s.name_ar}</div>
              <div className="muted" style={{ marginTop: 4 }}>{CATEGORY_AR[s.category]} · توصيل {formatYER(s.delivery_fee)}</div>
            </div>
            <span className="badge">فتح</span>
          </div>
        </Link>
      ))}

      <TabBar active="home" role="customer" />
    </div>
  );
}
