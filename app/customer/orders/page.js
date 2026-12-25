'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, STATUS_AR, formatYER } from '../../../lib/supabase';
import TabBar from '../../../components/TabBar';

export default function MyOrders() {
  const router = useRouter();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    let timer;
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.replace('/login');
      const { data } = await supabase.from('orders').select('*, stores(name_ar)').eq('customer_id', session.user.id).order('created_at', { ascending: false });
      setOrders(data || []);
      timer = setTimeout(load, 10000);
    }
    load();
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <div className="wrap">
      <div className="header"><h1>طلباتي</h1></div>
      {orders.length === 0 && <p className="muted" style={{ padding: 20 }}>لا توجد طلبات بعد.</p>}
      {orders.map((o) => (
        <div key={o.id} className="card">
          <div className="row">
            <b>{o.stores?.name_ar}</b>
            <span className={`badge ${o.status === 'rejected' || o.status === 'cancelled' ? 'bad' : o.status === 'delivered' ? '' : 'warn'}`}>{STATUS_AR[o.status]}</span>
          </div>
          <div className="muted" style={{ marginTop: 6 }}>{formatYER(o.total)} · {o.payment_method === 'cash' ? 'نقداً' : 'محفظة'} · {o.address}</div>
        </div>
      ))}
      <TabBar active="orders" role="customer" />
    </div>
  );
}
