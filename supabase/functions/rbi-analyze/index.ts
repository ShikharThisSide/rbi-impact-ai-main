// RBI Impact AI - Gemini Edge Function with model waterfall
// Models tried: gemini-2.5-flash -> gemini-2.5-flash-lite -> gemini-2.0-flash

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MODELS: { name: string; waitBeforeMs: number }[] = [
  { name: "gemini-2.5-flash", waitBeforeMs: 0 },
  { name: "gemini-2.5-flash-lite", waitBeforeMs: 2000 },
  { name: "gemini-2.0-flash", waitBeforeMs: 4000 },
];

const FINAL_WAIT_ON_429_MS = 8000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function callGemini(apiKey: string, model: string, prompt: string, useSearch = false) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const body: Record<string, unknown> = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.4 },
  };
  if (useSearch) {
    // Google Search grounding tool. Cannot combine with responseMimeType=json.
    body.tools = [{ google_search: {} }];
  } else {
    (body.generationConfig as Record<string, unknown>).responseMimeType = "application/json";
  }
  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return resp;
}

function buildAnalysisPrompt(input: any) {
  const {
    repoRate, crr, slr, stance, policyDate,
    repoChange, crrChange, slrChange, newStance,
    sectors,
  } = input;

  return `You are a senior RBI monetary policy analyst. The latest RBI Monetary Policy Committee decision is as follows: Repo Rate: ${repoRate}%, CRR: ${crr}%, SLR: ${slr}%, Policy Stance: ${stance}, Policy Date: ${policyDate}.

The user is running a What If scenario with the following hypothetical changes applied on top of current policy: Repo Rate change: ${repoChange} bps, CRR change: ${crrChange} bps, SLR change: ${slrChange} bps, New Stance: ${newStance}.

Analyze the combined and cumulative impact of these policy changes on the following sectors: ${sectors.join(", ")}.

For each sector return: sectorName, verdict (must be exactly one of: Positive, Negative, Neutral), impactExplanation (3 to 4 sentences of detailed analysis), confidenceScore (integer 0 to 100).

Also return: inrImpact (object with explanation string and direction string either Strengthening or Weakening), creditGrowthOutlook (object with explanation string and direction string either Expanding or Contracting), liquidityImpact (object with explanation string and direction string either Surplus or Deficit), keyRisks (array of 3 to 5 risk strings), executiveSummary (string of 4 to 6 sentences), policyDate (string of the actual RBI MPC meeting date this data is from).

Return ONLY a valid JSON object with this exact shape:
{
  "sectors": [{ "sectorName": "...", "verdict": "Positive|Negative|Neutral", "impactExplanation": "...", "confidenceScore": 0 }],
  "inrImpact": { "explanation": "...", "direction": "Strengthening|Weakening" },
  "creditGrowthOutlook": { "explanation": "...", "direction": "Expanding|Contracting" },
  "liquidityImpact": { "explanation": "...", "direction": "Surplus|Deficit" },
  "keyRisks": ["..."],
  "executiveSummary": "...",
  "policyDate": "..."
}
No markdown. No backticks. No explanation text outside the JSON. The JSON must be parseable directly with JSON.parse().`;
}

function buildPolicyPrompt() {
  return `Search the web right now for the latest RBI Monetary Policy Committee meeting decision in 2025 or 2026. Find the current repo rate, CRR, SLR, and policy stance as decided in the most recent MPC meeting. Return only a valid JSON object with these fields: repoRate (number), crr (number), slr (number), stance (string, one of Hawkish or Neutral or Accommodative or Withdrawal of Accommodation), policyDate (string in format Month YYYY like June 2025). No markdown. No backticks. Only raw JSON parseable with JSON.parse().`;
}

async function tryModel(apiKey: string, model: string, prompt: string, useSearch: boolean) {
  // Exponential backoff with jitter on 429: ~1s, 2s, 4s
  const backoffs = [1000, 2000, 4000];
  for (let attempt = 0; attempt <= backoffs.length; attempt++) {
    const resp = await callGemini(apiKey, model, prompt, useSearch);
    if (resp.status === 429) {
      if (attempt === backoffs.length) return { rateLimited: true as const };
      const jitter = Math.floor(Math.random() * 400);
      await sleep(backoffs[attempt] + jitter);
      continue;
    }
    if (!resp.ok) {
      const txt = await resp.text();
      return { error: `Model ${model} returned ${resp.status}: ${txt}` };
    }
    const data = await resp.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return { error: `Empty response from ${model}` };
    return { text };
  }
  return { rateLimited: true as const };
}

async function runWithWaterfall(apiKey: string, prompt: string, useSearch = false): Promise<string> {
  let lastError = "";
  for (let i = 0; i < MODELS.length; i++) {
    const { name, waitBeforeMs } = MODELS[i];
    if (waitBeforeMs > 0 && i > 0) await sleep(waitBeforeMs);
    const result = await tryModel(apiKey, name, prompt, useSearch);
    if ("text" in result && result.text) return result.text;
    if ("rateLimited" in result) {
      lastError = `Rate limited on ${name}`;
      continue;
    }
    lastError = result.error || `Model ${name} failed`;
    // non-429 hard error: try next model anyway
  }
  await sleep(FINAL_WAIT_ON_429_MS);
  throw new Error(lastError.startsWith("Rate limited") ? "All Gemini models rate limited. Please try again shortly." : lastError);
}

function stripFences(text: string) {
  return text.replace(/^```json\s*/i, "").replace(/^```\s*/, "").replace(/```\s*$/, "").trim();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  try {
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "GEMINI_API_KEY not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const action = body.action || "analyze";

    let prompt = "";
    if (action === "policy") {
      prompt = buildPolicyPrompt();
    } else {
      prompt = buildAnalysisPrompt(body);
    }

    const rawText = await runWithWaterfall(apiKey, prompt, action === "policy");
    const cleaned = stripFences(rawText);
    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (_e) {
      // try extract JSON object substring
      const match = cleaned.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("Gemini did not return valid JSON");
      parsed = JSON.parse(match[0]);
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message || "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
