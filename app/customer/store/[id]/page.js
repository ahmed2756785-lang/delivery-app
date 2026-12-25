'use client';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase, formatYER, CATEGORY_AR } from '../../../../lib/supabase';
import TabBar from '../../../../components/TabBar';

const CART_KEY = 'cart';

export default function StorePage() {
  const { id } = useParams();
  const router = useRouter();
  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({});
  const [showCheckout, setShowCheckout] = useState(false);
  const [address, setAddress] = useState('');
  const [payment, setPayment] = useState('cash');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.replace('/login');
      const { data: s } = await supabase.from('stores').select('*').eq('id', id).single();
      const { data: p } = await supabase.from('products').select('*').eq('store_id', id).eq('is_available', true).order('name');
      setStore(s);
      setProducts(p || []);
      const saved = JSON.parse(localStorage.getItem(CART_KEY) || '{}');
      setCart(saved.storeId === id ? saved.items : {});
    })();
  }, [id, router]);

  function update(next) {
    setCart(next);
    localStorage.setItem(CART_KEY, JSON.stringify({ storeId: id, items: next }));
  }

  function change(productId, delta) {
    const current = cart[productId] || 0;
    const product = products.find((p) => p.id === productId);
    const qty = Math.max(0, Math.min(current + delta, product?.stock ?? 99));
    const next = { ...cart, [productId]: qty };
    if (qty === 0) delete next[productId];
    update(next);
  }

  const lines = useMemo(() => products.filter((p) => cart[p.id]).map((p) => ({ ...p, qty: cart[p.id] })), [products, cart]);
  const subtotal = lines.reduce((sum, l) => sum + l.qty * l.price, 0);
  const deliveryFee = store?.delivery_fee || 0;
  const total = subtotal + deliveryFee;

  async function placeOrder() {
    setError('');
    if (!address.trim()) return setError('أدخل عنوان التوصيل');
    if (lines.length === 0) return setError('السلة فارغة');
    setBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const { data: order, error: orderErr } = await supabase.from('orders').insert({
        customer_id: session.user.id,
        store_id: id,
        subtotal,
        delivery_fee: deliveryFee,
        total,
        payment_method: payment,
        address,
        status: 'new',
      }).select().single();
      if (orderErr) throw orderErr;
      const items = lines.map((l) => ({ order_id: order.id, product_id: l.id, name: l.name, qty: l.qty, unit_price: l.price }));
      const { error: itemsErr } = await supabase.from('order_items').insert(items);
      if (itemsErr) throw itemsErr;
      localStorage.removeItem(CART_KEY);
      router.replace('/customer/orders');
    } catch (err) {
      setError(err.message || 'تعذّر إرسال الطلب');
    } finally {
      setBusy(false);
    }
  }

  if (!store) return <div className="wrap" style={{ padding: 40, textAlign: 'center' }}>جارٍ التحميل...</div>;

  return (
    <div className="wrap">
      <div className="header">
        <small>{CATEGORY_AR[store.category]}</small>
        <h1>{store.name_ar}</h1>
        <small>توصيل {formatYER(deliveryFee)}</small>
      </div>

      {products.length === 0 && <p className="muted" style={{ padding: 20 }}>لا توجد منتجات متاحة حالياً.</p>}
      {products.map((p) => (
        <div key={p.id} className="card row">
          <div>
            <div style={{ fontWeight: 800 }}>{p.name}</div>
            <div className="muted">{formatYER(p.price)} · المتوفر {p.stock}</div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <button className="chip" onClick={() => change(p.id, -1)}>−</button>
            <span style={{ minWidth: 18, textAlign: 'center', fontWeight: 800 }}>{cart[p.id] || 0}</span>
            <button className="chip on" onClick={() => change(p.id, 1)}>+</button>
          </div>
        </div>
      ))}

      {lines.length > 0 && (
        <div style={{ position: 'fixed', bottom: 80, left: '50%', transform: 'translateX(-50%)', width: 'calc(100% - 40px)', maxWidth: 440 }}>
          <button className="btn" onClick={() => setShowCheckout(true)}>إتمام الطلب · {formatYER(total)}</button>
        </div>
      )}

      {showCheckout && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 20 }}>
          <div style={{ background: '#fff', width: '100%', maxWidth: 480, borderRadius: '22px 22px 0 0', padding: 20 }}>
            <div className="row"><b>تفاصيل الطلب</b><button className="chip" onClick={() => setShowCheckout(false)}>إغلاق</button></div>
            <div className="muted" style={{ marginTop: 8 }}>المجموع الفرعي {formatYER(subtotal)} · التوصيل {formatYER(deliveryFee)}</div>
            <div style={{ fontWeight: 800, marginTop: 6 }}>الإجمالي {formatYER(total)}</div>

            <label className="label">عنوان التوصيل في رداع</label>
            <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="الحي، الشارع، معلم قريب" />

            <label className="label">طريقة الدفع</label>
            <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
              <button className={`chip ${payment === 'cash' ? 'on' : ''}`} onClick={() => setPayment('cash')}>نقداً عند الاستلام</button>
              <button className={`chip ${payment === 'wallet' ? 'on' : ''}`} onClick={() => setPayment('wallet')}>محفظة</button>
            </div>
            {payment === 'wallet' && store.wallet_number && (
              <div className="muted" style={{ marginTop: 8 }}>حوّل إلى {store.wallet_provider}: {store.wallet_number}</div>
            )}

            {error && <div className="msg">{error}</div>}
            <div style={{ marginTop: 14 }}><button className="btn" disabled={busy} onClick={placeOrder}>{busy ? '...' : 'تأكيد الطلب'}</button></div>
          </div>
        </div>
      )}

      <TabBar active="home" role="customer" />
    </div>
  );
}
