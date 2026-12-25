'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, STATUS_AR, formatYER } from '../../lib/supabase';
import TabBar from '../../components/TabBar';

const NEXT_ACTION = {
  new: [['accepted', 'قبول الطلب'], ['rejected', 'رفض']],
  accepted: [['preparing', 'بدء التحضير']],
  preparing: [['ready', 'جاهز للتوصيل']],
};

export default function StoreDashboard() {
  const router = useRouter();
  const [store, setStore] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async (storeId) => {
    const { data: o } = await supabase.from('orders').select('*, order_items(*)').eq('store_id', storeId).order('created_at', { ascending: false });
    const { data: p } = await supabase.from('products').select('*').eq('store_id', storeId).order('name');
    setOrders(o || []);
    setProducts(p || []);
  }, []);

  useEffect(() => {
    let timer;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.replace('/login');
      const { data: s } = await supabase.from('stores').select('*').eq('owner_id', session.user.id).single();
      if (!s) return router.replace('/login');
      setStore(s);
      const tick = async () => { await load(s.id); timer = setTimeout(tick, 10000); };
      tick();
    })();
    return () => clearTimeout(timer);
  }, [router, load]);

  async function setStatus(orderId, status) {
    await supabase.from('orders').update({ status, updated_at: new Date().toISOString() }).eq('id', orderId);
    if (store) load(store.id);
  }

  async function addProduct(e) {
    e.preventDefault();
    setError('');
    const { error: err } = await supabase.from('products').insert({ store_id: store.id, name, price: Number(price), stock: Number(stock) });
    if (err) return setError(err.message);
    setName(''); setPrice(''); setStock('');
    load(store.id);
  }

  async function toggleAvailable(p) {
    await supabase.from('products').update({ is_available: !p.is_available }).eq('id', p.id);
    load(store.id);
  }

  if (!store) return <div className="wrap" style={{ padding: 40, textAlign: 'center' }}>جارٍ التحميل...</div>;

  const statusBadge = store.status === 'approved' ? 'badge' : store.status === 'suspended' ? 'badge bad' : 'badge warn';
  const statusText = store.status === 'approved' ? 'المتجر مفعّل' : store.status === 'suspended' ? 'المتجر موقوف' : 'بانتظار موافقة الإدارة';

  return (
    <div className="wrap">
      <div className="header">
        <h1>{store.name_ar}</h1>
        <div style={{ marginTop: 8 }}><span className={statusBadge}>{statusText}</span></div>
      </div>

      <h3 style={{ margin: '16px 20px 0' }}>الطلبات</h3>
      {orders.length === 0 && <p className="muted" style={{ padding: '0 20px' }}>لا توجد طلبات.</p>}
      {orders.map((o) => (
        <div key={o.id} className="card">
          <div className="row"><b>طلب #{o.id.slice(0, 6)}</b><span className="badge">{STATUS_AR[o.status]}</span></div>
          <div className="muted" style={{ marginTop: 6 }}>{o.order_items?.map((i) => `${i.name} × ${i.qty}`).join(' · ')}</div>
          <div className="muted">{formatYER(o.total)} · {o.payment_method === 'cash' ? 'نقداً' : 'محفظة'} · {o.address}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            {(NEXT_ACTION[o.status] || []).map(([status, label]) => (
              <button key={status} className={`btn ${status === 'rejected' ? 'danger' : ''}`} style={{ height: 42 }} onClick={() => setStatus(o.id, status)}>{label}</button>
            ))}
          </div>
        </div>
      ))}

      <h3 style={{ margin: '16px 20px 0' }}>المنتجات</h3>
      <form onSubmit={addProduct} className="card">
        <label className="label">اسم المنتج</label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
        <div className="grid2" style={{ padding: 0, margin: 0 }}>
          <div><label className="label">السعر</label><input className="input" type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)} required /></div>
          <div><label className="label">الكمية</label><input className="input" type="number" min="0" value={stock} onChange={(e) => setStock(e.target.value)} required /></div>
        </div>
        {error && <div className="msg" style={{ margin: '10px 0 0' }}>{error}</div>}
        <div style={{ marginTop: 12 }}><button className="btn" type="submit">إضافة المنتج</button></div>
      </form>

      {products.map((p) => (
        <div key={p.id} className="card row">
          <div>
            <div style={{ fontWeight: 800 }}>{p.name}</div>
            <div className="muted">{formatYER(p.price)} · المخزون {p.stock}</div>
          </div>
          <button className={`chip ${p.is_available ? 'on' : ''}`} onClick={() => toggleAvailable(p)}>{p.is_available ? 'متوفر' : 'مخفي'}</button>
        </div>
      ))}

      <TabBar active="home" role="store" />
    </div>
  );
}
