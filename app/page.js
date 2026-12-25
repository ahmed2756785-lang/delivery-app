'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../lib/supabase';

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.replace('/login');
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
      const role = profile?.role || 'customer';
      router.replace(role === 'store' ? '/store' : role === 'driver' ? '/driver' : '/customer');
    })();
  }, [router]);
  return <div className="wrap" style={{ padding: 40, textAlign: 'center' }}>جارٍ التحميل...</div>;
}
