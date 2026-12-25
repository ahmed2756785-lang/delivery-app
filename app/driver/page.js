'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, formatYER } from '../../lib/supabase';
import TabBar from '../../components/TabBar';

export default function DriverPage() {
  const router = useRouter();
  const [userId, setUserId] = useState(null);
  const [available, setAvailable] = useState([]);
  const [mine, setMine] = useState([]);

  const load = useCallback(async (uid) => {
    const { data: a } = await supabase.from('orders').select('*, stores(name_ar, address)').eq('status', 'ready').is('driver_id', null).order('created_at');
    const { data: m } = await supabase.from('orders').select('*, stores(name_ar, address)').eq('driver_id', uid).in('status', ['on_way']).order('created_at');
    setAvailable(a || []);
    setMine(m || []);
  }, []);

  useEffect(() => {
    let timer;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.replace('/login');
      setUserId(session.user.id);
      const tick = async () => { await load(session.user.id); timer = setTimeout(tick, 10000); };
      tick();
    })();
    return () => clearTimeout(timer);
  }, [router, load]);

  async function accept(orderId) {
    await supabase.from('orders').update({ driver_id: userId, status: 'on_way', updated_at: new Date().toISOString() }).eq('id', orderId).is('driver_id', null);
    load(userId);
  }

  async function delivered(orderId) {
    await supabase.from('orders').update({ status: 'delivered', updated_at: new Date().toISOString() }).eq('id', orderId).eq('driver_id', userId);
    load(userId);
  }

  return (
    <div className="wrap">
      <div className="header"><h1>التوصيل</h1></div>

      <h3 style={{ margin: '16px 20px 0' }}>طلباتي الحالية</h3>
      {mine.length === 0 && <p className="muted" style={{ padding: '0 20px' }}>لا توجد طلبات قيد التوصيل.</p>}
      {mine.map((o) => (
        <div key={o.id} className="card">
          <b>{o.stores?.name_ar}</b>
          <div className="muted" style={{ marginTop: 6 }}>استلام من: {o.stores?.address}</div>
          <div className="muted">تسليم إلى: {o.address}</div>
          <div className="muted">{formatYER(o.total)} · {o.payment_method === 'cash' ? 'تحصيل نقداً' : 'مدفوع بالمحفظة'}</div>
          <div style={{ marginTop: 10 }}><button className="btn" onClick={() => delivered(o.id)}>تم التسليم</button></div>
        </div>
      ))}

      <h3 style={{ margin: '16px 20px 0' }}>طلبات جاهزة</h3>
      {available.length === 0 && <p className="muted" style={{ padding: '0 20px' }}>لا توجد طلبات جاهزة الآن.</p>}
      {available.map((o) => (
        <div key={o.id} className="card">
          <b>{o.stores?.name_ar}</b>
          <div className="muted" style={{ marginTop: 6 }}>{o.address} · {formatYER(o.delivery_fee)} أجرة التوصيل</div>
          <div style={{ marginTop: 10 }}><button className="btn" onClick={() => accept(o.id)}>قبول التوصيل</button></div>
        </div>
      ))}

      <TabBar active="home" role="driver" />
    </div>
  );
}
