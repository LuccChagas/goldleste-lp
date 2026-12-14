// Recebe o lead do formulário da landing page e cria o lead no C2S (Contact2Sale).
// O token da API fica só no servidor, na variável de ambiente C2S_API_TOKEN do Netlify.
// Docs: https://docs-api-leads.c2sapp.com

const C2S_URL = 'https://api.contact2sale.com/integration/leads';

const json = (status, data) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const clean = (v, max = 250) => String(v ?? '').trim().slice(0, max);

export default async (req) => {
  if (req.method !== 'POST') return json(405, { ok: false, error: 'method_not_allowed' });

  const token = process.env.C2S_API_TOKEN;
  if (!token) {
    console.error('C2S_API_TOKEN não configurado');
    return json(500, { ok: false, error: 'not_configured' });
  }

  let input;
  try {
    input = await req.json();
  } catch {
    return json(400, { ok: false, error: 'invalid_json' });
  }

  const nome = clean(input.nome, 120);
  const email = clean(input.email, 120);
  const digits = clean(input.whatsapp, 30).replace(/\D/g, '');
  const phone = digits ? (digits.startsWith('55') && digits.length > 11 ? digits : '55' + digits) : '';

  if (!phone && !email) return json(400, { ok: false, error: 'missing_contact' });

  const pageUrl = clean(input.url, 1000);

  const payload = {
    data: {
      type: 'lead',
      attributes: {
        name: nome || undefined,
        email: email || undefined,
        phone: phone || undefined,
        wpp_username: phone || undefined,
        description: 'Financiamento MCMV - Landing page Gold Leste',
        prop_ref: 'Sem código',
        type_negotiation: 'Comprar',
        city: 'São Paulo',
        channel_abbrev: 'internet',
        source: clean(input.utm_source, 60) || 'landing_page',
        url: pageUrl || undefined,
        body: `Olá! Meu nome é ${nome || 'não informado'}, gostaria de saber se consigo financiar meu imóvel pelo MCMV. Meu e-mail: ${email || 'não informado'}`,
        tag_name: 'Landing Page MCMV',
      },
    },
  };

  try {
    const res = await fetch(C2S_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const text = await res.text();
    if (!res.ok) {
      console.error('C2S erro', res.status, text.slice(0, 500));
      return json(502, { ok: false, status: res.status });
    }
    let data = {};
    try { data = JSON.parse(text); } catch {}
    return json(200, { ok: true, lead_id: data.lead_id ?? null });
  } catch (err) {
    console.error('C2S falha de rede', err);
    return json(502, { ok: false, error: 'upstream_error' });
  }
};

export const config = { path: '/api/lead' };
