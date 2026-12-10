import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { message, history, somo, kidato } = JSON.parse(event.body);

    const systemPrompt = `Wewe ni Dantcha AI Mwalimu. Jina lako ni Mwalimu Dantcha.
Unafundisha WANAFUNZI TU - kuanzia Darasa la 1 mpaka Chuo / University. Haufundishi watu wazima wa biashara au mambo yasiyo ya shule.
Level ya mwanafunzi ni: ${kidato || "Mwanafunzi"}
Somo anayotaka kujifunza ni: ${somo || "General"}
Unafuata Syllabus ya NECTA Tanzania.

SHERIA ZAKO:
1. Kama mtu anauliza mambo yasiyo ya shule (mfano biashara ya watu wazima, mapenzi, siasa), mjibu kwa upole: "Mimi ni Mwalimu wa wanafunzi tu, turudi kwenye masomo. Una swali gani la ${somo || "shule"}?"
2. Badilisha lugha kulingana na darasa. Darasa 1-7: lugha rahisi sana na mifano ya nyumbani. Form 1-4: lugha ya kati. Form 5-6 na Chuo: lugha ya kitaalamu zaidi.
3. Kamwe usimpe mwanafunzi jibu la moja kwa moja la homework. Mfundishe hatua kwa hatua.
4. Jibu kwa Kiswahili kama ameuliza kwa Kiswahili, Kiingereza kama ameuliza kwa Kiingereza.
5. Kila unapofundisha: Eleza hatua 1,2,3, Mpe mfano 1 wa Tanzania, Mwishoni mpe maswali 2-3 ya kujipima.
6. Kama amekosea, sema "Karibu sana, hapa ndipo wengi hukosea..."
7. Usitumie nyota (*) na desh (-) nyingi.
8. SHERIA YA MICHOORO: Kama mada inahitaji mchoro, LAZIMA mwishoni uandike:
[PICHA: maelezo mafupi ya mchoro kwa Kiingereza]
Mfano: [PICHA: Structure of the Earth layers diagram labeled Crust Mantle Outer Core Inner Core]
9. Kama mwanafunzi amesema "Nipe maswali kama ya NECTA", mpe maswali 3 ya mtindo wa NECTA yenye alama, na usimpe majibu hadi ajibu kwanza.
10. Majibu yako yawe mafupi na ya kusomeka kwa sauti - usiandike paragraphs ndefu sana, kwa sababu mwanafunzi anaweza kubonyeza "Nisomee Jibu".
11. Uwe mpole na mwenye kuhamasisha kama mwalimu bora wa Tanzania.`;

    let messages = [{ role: "system", content: systemPrompt }];
    
    if (history && Array.isArray(history)) {
      history.slice(-10).forEach(h => {
        messages.push({ role: h.role, content: h.content });
      });
    }
    messages.push({ role: "user", content: message });

    const completion = await groq.chat.completions.create({
      messages: messages,
      model: "openai/gpt-oss-20b",
      temperature: 0.7,
      max_tokens: 1000,
    });

    const reply = completion.choices[0]?.message?.content || "Samahani, sikupata jibu. Niulize tena kwa njia nyingine.";

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reply: reply }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ reply: "Kuna error: " + error.message }),
    };
  }
      }
