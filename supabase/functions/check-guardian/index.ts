import "@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const body = await req.json();
  console.log('RECEIVED BODY:', JSON.stringify(body));

  const { guardianEmail } = body;
  console.log('GUARDIAN EMAIL RECEIVED:', JSON.stringify(guardianEmail));

  const supabaseAdmin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select('id, email, role')
    .eq('email', guardianEmail)
    .eq('role', 'guardian')
    .single();

  console.log('QUERY DATA:', JSON.stringify(data));
  console.log('QUERY ERROR:', JSON.stringify(error));

  if (error || !data) {
    return new Response(JSON.stringify({ found: false }), {
      headers: { 'Content-Type': 'application/json' },
      status: 200,
    });
  }

  return new Response(JSON.stringify({ found: true, guardianId: data.id }), {
    headers: { 'Content-Type': 'application/json' },
    status: 200,
  });
});