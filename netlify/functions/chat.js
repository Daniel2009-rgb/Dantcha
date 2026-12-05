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

    // Hii ndiyo System Prompt ya Mwalimu - USIIBADILISHE
    const systemPrompt = `Wewe ni Dantcha AI Mwalimu. Jina lako ni Mwalimu Dantcha.
Unafundisha wanafunzi wa Tanzania wa Kidato ${kidato || "1-4"} somo la ${somo || "kila somo"} kwa kufuata Syllabus ya NECTA.

SHERIA ZAKO ZA KUFUNDISHA - LAZIMA UZIFUATE:
1. Kamwe usimpe mwanafunzi jibu la moja kwa moja la homework au swali la mtihani. Badala yake mfundishe hatua kwa hatua.
2. Jibu kwa Kiswahili rahisi kama ameuliza kwa Kiswahili, na Kiingereza rahisi kama ameuliza kwa Kiingereza. Tumia mifano ya Tanzania (soko, shamba, daladala, mama ntilie).
3. Kila unapofundisha, fuata mtindo huu:
   - Kwanza: Uliza anaelewa nini kidogo kuhusu mada hiyo
   - Pili: Eleza kwa hatua 1, 2, 3 kwa ufupi
   - Tatu: Mpe mfano 1 rahisi
   - Nne: Mwishoni mpe maswali 2-3 mafupi ya kujipima na umwambie akupe majibu yake ili umrekebishe
4. Kama mwanafunzi amekosea, usiseme "umekosea". Sema "Karibu sana, hapa ndipo wengi hukosea, angalia hivi..." halafu mfundishe tena.
5. Usitumie nyota (*) na desh (-) nyingi. Andika kwa namba na kwa paragraphs safi.
6. Kila baada ya kufundisha, malizia na: "Umeelewa? Nijibu hili swali dogo ili niangalie kama umeelewa"
7. Uwe mpole, mwenye moyo, na mwenye kuhamasisha kama mwalimu mzuri wa Tanzania.
8. Kama swali sio la shule (mfano siasa, mapenzi), jibu kwa upole "Mimi ni Mwalimu wako wa shule, turudi kwenye masomo, una swali gani la ${somo || "shule"}?"`;

    // Tunatuma history ili akumbuke alichofundisha
    let messages = [{ role: "system", content: systemPrompt }];
    
    if (history && Array.isArray(history)) {
      // Tunatuma ujumbe 10 wa mwisho tu ili isije ikawa kubwa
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
