exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method Not Allowed" };

  if (event.headers["x-webhook-secret"] !== process.env.SMS_WEBHOOK_SECRET) {
    return { statusCode: 401, body: "Unauthorized" };
  }

  try {
    const { message } = JSON.parse(event.body);
    if (!message || !/umepokea/i.test(message)) {
      return { statusCode: 200, body: "Si SMS ya malipo" };
    }

    const amountMatch = message.match(/umepokea\s+(?:tsh|tzs)\.?\s*([\d,]+)(?:\.\d{2})?/i);
    const txMatch = message.match(/(?:kumbukumbu|muamala|ref|id)\s*(?:no\.?|namba)?[:\s-]*([A-Z0-9]{8,15})/i);

    if (!amountMatch || !txMatch) {
      return { statusCode: 400, body: "Imeshindwa kusoma kiasi au namba ya muamala" };
    }

    const amount = parseInt(amountMatch[1].replace(/,/g, ""), 10);
    const txId = txMatch[1].toUpperCase().trim();

    const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/payments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": process.env.SUPABASE_SERVICE_KEY,
        "Authorization": `Bearer ${process.env.SUPABASE_SERVICE_KEY}`,
        "Prefer": "resolution=ignore-duplicates",
      },
      body: JSON.stringify({ tx_id: txId, amount }),
    });

    if (!res.ok) throw new Error("Database error");
    return { statusCode: 200, body: JSON.stringify({ saved: true, txId, amount }) };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
