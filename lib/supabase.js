import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_KEY,
  { auth: { persistSession: true, autoRefreshToken: true } }
);

// Accounts use phone + password. Supabase needs an email internally, so the phone becomes a synthetic address.
export function phoneToEmail(phone) {
  return `${phone.replace(/\D/g, '')}@deliveryapp.com`;
}

export const STATUS_AR = {
  new: 'جديد',
  accepted: 'مقبول',
  preparing: 'قيد التحضير',
  ready: 'جاهز للتوصيل',
  on_way: 'في الطريق',
  delivered: 'تم التسليم',
  rejected: 'مرفوض',
  cancelled: 'ملغى',
};

export const CATEGORY_AR = {
  grocery: 'سوبر ماركت',
  pharmacy: 'صيدلية',
  bakery: 'مخبز',
  produce: 'خضار وفواكه',
};

export function formatYER(n) {
  return `${Number(n || 0).toLocaleString('en-US')} ر.ي`;
}
