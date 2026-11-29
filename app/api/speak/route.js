const spokenLanguages = new Set(['en-IN', 'hi-IN', 'bn-IN', 'gu-IN', 'kn-IN', 'ml-IN', 'mr-IN', 'od-IN', 'pa-IN', 'ta-IN', 'te-IN']);
const v4 = (female, male) => ({ female: { model: 'bulbul:v4-flash', speaker: female }, male: { model: 'bulbul:v4-flash', speaker: male } });
const v3 = (female, male) => ({ female: { model: 'bulbul:v3', speaker: female }, male: { model: 'bulbul:v3', speaker: male } });
const voices = {
  'en-IN': v4('aparna_en_companion', 'shubh_en_narration_gentle'),
  'hi-IN': v4('aparna_hi_customer', 'shubh_hi_customer'),
  'bn-IN': v4('roopa_bn_conversational', 'arnab_bn_conversation'),
  'gu-IN': v4('pooja_gu_customer', 'bhavik_gu_conversation'),
  'kn-IN': v4('chaitra_kn_conversation', 'chetan_kn_conversation'),
  'mr-IN': v4('ishita_mr_conversational', 'nilesh_mr_conversation'),
  'te-IN': v4('kavitha_te_conversation', 'tarun_te_narration'),
  'ml-IN': v3('pooja', 'shubh'),
  'od-IN': v3('ritu', 'shubh'),
  'pa-IN': v3('roopa', 'mani'),
  'ta-IN': v3('ishita', 'ratan'),
};

export async function POST(request) {
  try {
    const key = process.env.SARVAM_API_KEY;
    if (!key) return Response.json({ error: 'Speech service is not configured' }, { status: 503 });
    const { text, language_code, voice_gender = 'female' } = await request.json();
    if (typeof text !== 'string' || !text.trim() || text.length > 2500 || !spokenLanguages.has(language_code) || !['female', 'male'].includes(voice_gender)) {
      return Response.json({ error: 'Invalid speech request' }, { status: 400 });
    }
    const voice = voices[language_code][voice_gender];
    const response = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'api-subscription-key': key },
      body: JSON.stringify({
        text: text.trim(), language_code, ...voice,
        output_audio_codec: 'wav', enable_preprocessing: true,
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) return Response.json({ error: 'Speech synthesis unavailable' }, { status: 503 });
    const result = await response.json();
    if (!Array.isArray(result.audios) || typeof result.audios[0] !== 'string') {
      return Response.json({ error: 'Speech synthesis returned no audio' }, { status: 502 });
    }
    return new Response(Buffer.from(result.audios[0], 'base64'), {
      headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store' },
    });
  } catch {
    return Response.json({ error: 'Speech synthesis unavailable' }, { status: 502 });
  }
}
