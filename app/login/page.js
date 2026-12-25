'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, phoneToEmail, CATEGORY_AR } from '../../lib/supabase';

export default function Login() {
  const router = useRouter();
  const [role, setRole] = useState('customer');
  const [mode, setMode] = useState('login');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [category, setCategory] = useState('grocery');
  const [walletProvider, setWalletProvider] = useState('');
  const [walletNumber, setWalletNumber] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const email = phoneToEmail(phone);
      if (mode === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { role, full_name: fullName, phone } },
        });
        if (err) throw err;
        if (!data.session) throw new Error('تعذّر إنشاء الجلسة. تأكد من إيقاف تأكيد البريد في إعدادات Supabase.');
        if (role === 'store') {
          const { error: storeErr } = await supabase.from('stores').insert({
            owner_id: data.user.id,
            name_ar: storeName,
            category,
            wallet_provider: walletProvider || null,
            wallet_number: walletNumber || null,
            address,
            status: 'pending',
          });
          if (storeErr) throw storeErr;
        }
      }
      const { data: { session } } = await supabase.auth.getSession();
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
      const r = profile?.role || 'customer';
      router.replace(r === 'store' ? '/store' : r === 'driver' ? '/driver' : '/customer');
    } catch (err) {
      setError(err.message || 'حدث خطأ');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wrap" style={{ background: 'linear-gradient(180deg,#0B1208 0%,#050805 55%,#000 100%)', color: '#fff', padding: '60px 24px 40px' }}>
      <h1 style={{ margin: 0, fontSize: 30, textAlign: 'center' }}>أهلاً بك</h1>
      <p style={{ color: '#B9C7A4', textAlign: 'center', fontSize: 15, lineHeight: 1.6 }}>توصيل من السوبر ماركت والصيدليات في رداع</p>

      <div style={{ display: 'flex', gap: 8, padding: 5, borderRadius: 16, background: 'rgba(255,255,255,.06)', marginTop: 24 }}>
        {[['customer', 'عميل'], ['store', 'صاحب متجر'], ['driver', 'مندوب']].map(([v, label]) => (
          <button key={v} type="button" onClick={() => setRole(v)}
            style={{ flex: 1, height: 44, borderRadius: 12, border: 'none', fontWeight: 800, background: role === v ? 'linear-gradient(180deg,#8DB045,#5E7D2E)' : 'transparent', color: role === v ? '#fff' : '#B9C7A4' }}>
            {label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
        {[['login', 'دخول'], ['signup', 'حساب جديد']].map(([v, label]) => (
          <button key={v} type="button" onClick={() => setMode(v)}
            style={{ flex: 1, height: 40, borderRadius: 12, border: '1px solid rgba(255,255,255,.12)', background: mode === v ? 'rgba(255,255,255,.12)' : 'transparent', color: '#fff', fontWeight: 700 }}>
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={submit} style={{ marginTop: 16 }}>
        {mode === 'signup' && (
          <>
            <label style={lbl}>الاسم الكامل</label>
            <input style={inp} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </>
        )}
        {mode === 'signup' && role === 'store' && (
          <>
            <label style={lbl}>اسم المتجر</label>
            <input style={inp} value={storeName} onChange={(e) => setStoreName(e.target.value)} required />
            <label style={lbl}>نوع النشاط</label>
            <select style={inp} value={category} onChange={(e) => setCategory(e.target.value)}>
              {Object.entries(CATEGORY_AR).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
            </select>
            <label style={lbl}>عنوان المتجر</label>
            <input style={inp} value={address} onChange={(e) => setAddress(e.target.value)} required />
            <label style={lbl}>المحفظة (اختياري)</label>
            <input style={inp} placeholder="مثال: جيب / كاش / فلوسك" value={walletProvider} onChange={(e) => setWalletProvider(e.target.value)} />
            <label style={lbl}>رقم المحفظة</label>
            <input style={inp} value={walletNumber} onChange={(e) => setWalletNumber(e.target.value)} />
          </>
        )}
        <label style={lbl}>رقم الجوال</label>
        <input style={inp} type="tel" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        <label style={lbl}>كلمة المرور</label>
        <input style={inp} type="password" dir="ltr" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />

        {error && <div style={{ marginTop: 12, padding: 12, borderRadius: 12, background: '#F6E3DE', color: '#8A3B2C', fontSize: 14 }}>{error}</div>}

        <button type="submit" disabled={busy}
          style={{ marginTop: 22, width: '100%', height: 56, borderRadius: 16, border: 'none', background: 'linear-gradient(180deg,#8DB045,#5E7D2E)', color: '#fff', fontSize: 17, fontWeight: 800 }}>
          {busy ? '...' : mode === 'login' ? 'دخول' : 'إنشاء الحساب'}
        </button>
      </form>
    </div>
  );
}

const lbl = { display: 'block', fontSize: 14, color: '#B9C7A4', marginTop: 12 };
const inp = { width: '100%', height: 50, borderRadius: 14, border: '1px solid rgba(169,197,90,.35)', background: 'rgba(255,255,255,.06)', color: '#fff', padding: '0 14px', fontSize: 16, marginTop: 6 };
