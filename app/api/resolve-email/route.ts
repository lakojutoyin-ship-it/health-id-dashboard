// app/api/resolve-email/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE! // server-only
);

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const pid = searchParams.get('pid');
  if (!pid) return NextResponse.json({ error: 'missing pid' }, { status: 400 });

  const { data, error } = await admin
    .from('profiles')
    .select('email')
    .eq('patient_id', pid)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ email: data?.email ?? null });
}
