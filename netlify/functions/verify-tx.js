exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method Not Allowed" };

  const headers = {
    "Content-Type": "application/json",
    "apikey": process.env.SUPABASE_SERVICE_KEY,
    "Authorization": `Bearer ${process.env.SUPABASE_SERVICE_KEY}`,
  };

  try {
    const { txId, phone } = JSON.parse(event.body);
    const cleanPhone = (phone || "").replace(/\D/g, "").slice(-9); // Inachukua tarakimu 9 za mwisho
    const cleanId = (txId || "").toUpperCase().trim();

    if (!cleanPhone || cleanPhone.length < 9) {
      return { statusCode: 400, body: JSON.stringify({ valid: false, message: "Weka namba yako ya simu kwa usahihi." }) };
    }

    // Kama mwanafunzi hana code mpya (anataka kurudisha akaunti yake akibadilisha simu)
    if (!cleanId) {
      const subRes = await fetch(`${process.env.SUPABASE_URL}/rest/v1/subscriptions?phone=eq.${cleanPhone}`, { headers });
      const subs = await subRes.json();
      if (subs.length > 0 && new Date(subs[0].expires_at) > new Date()) {
        return { statusCode: 200, body: JSON.stringify({ valid: true, expiresAt: subs[0].expires_at }) };
      }
      return { statusCode: 400, body: JSON.stringify({ valid: false, message: "Weka Kumbukumbu Namba ya muamala." }) };
    }

    // Tafuta muamala kwenye Supabase
    const payRes = await fetch(`${process.env.SUPABASE_URL}/rest/v1/payments?tx_id=eq.${encodeURIComponent(cleanId)}`, { headers });
    const records = await payRes.json();

    if (!records || records.length === 0) {
      return { statusCode: 404, body: JSON.stringify({ valid: false, message: "Muamala haujapatikana. Subiri sekunde 10 kisha jaribu tena." }) };
    }
    if (records[0].is_used) {
      return { statusCode: 400, body: JSON.stringify({ valid: false, message: "Kumbukumbu namba hii imeshatumika!" }) };
    }

    // Panga siku za kifurushi
    const amt = records[0].amount;
    let days = amt >= 15000 ? 90 : amt >= 5000 ? 30 : amt >= 1000 ? 7 : amt >= 200 ? 1 : 0;
    if (days === 0) {
      return { statusCode: 400, body: JSON.stringify({ valid: false, message: "Kiasi hakitoshi kifurushi." }) };
    }

    // Weka alama kuwa code imetumika
    await fetch(`${process.env.SUPABASE_URL}/rest/v1/payments?tx_id=eq.${encodeURIComponent(cleanId)}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ is_used: true }),
    });

    // Hifadhi tarehe ya kuisha kifurushi kwa namba ya mwanafunzi
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    await fetch(`${process.env.SUPABASE_URL}/rest/v1/subscriptions`, {
      method: "POST",
      headers: { ...headers, "Prefer": "resolution=merge-duplicates" },
      body: JSON.stringify({ phone: cleanPhone, expires_at: expiresAt }),
    });

    return { statusCode: 200, body: JSON.stringify({ valid: true, days, expiresAt }) };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ valid: false, message: "Tatizo la mtandao, jaribu tena." }) };
  }
};
