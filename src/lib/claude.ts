import Anthropic from '@anthropic-ai/sdk';

let client: Anthropic | null = null;

function getClient(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  if (!client) {
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return client;
}

export async function generateDigest(contextJson: string): Promise<{ body: string; model: string; tokens: number } | null> {
  const anthropic = getClient();
  if (!anthropic) return null;

  const model = process.env.ANTHROPIC_DIGEST_MODEL || 'claude-sonnet-4-20250514';

  const systemPrompt = `You are the operations analyst for LightWork AI, a 20-person PropTech startup with 5 departments (Management, Engineering, Product, Commercial, Operations). Produce a weekly status digest for the co-founders. Be direct. Use bullet points. Lead with risks.

For each of the 5 departments, write exactly 3 lines:
- ✅ Shipped: [what completed this week]
- ⚠️ At risk: [what's slipping or blocked]
- 📅 Next week: [key deadlines in the next 7 days]

Then a final "🎯 Priorities for the Founder's Associate" section with the top 3 items to chase this week, each as a specific action (verb + who + why).

Be under 400 words total. Do not editorialise. Do not add congratulations or filler. Only reference data present in the context JSON provided; if a department has nothing to report, say so in one line.`;

  try {
    const response = await anthropic.messages.create({
      model,
      max_tokens: 1024,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: `Here is the structured operations data for this week:\n\n${contextJson}`,
        },
      ],
    });

    const body = response.content
      .filter((c) => c.type === 'text')
      .map((c) => c.type === 'text' ? c.text : '')
      .join('\n');

    return {
      body,
      model,
      tokens: response.usage.input_tokens + response.usage.output_tokens,
    };
  } catch (error) {
    console.error('Claude digest generation failed:', error);
    return null;
  }
}

export async function generateRiskRecommendation(riskDetail: string): Promise<string | null> {
  const anthropic = getClient();
  if (!anthropic) return null;

  const model = process.env.ANTHROPIC_RISK_MODEL || 'claude-sonnet-4-20250514';

  try {
    const response = await anthropic.messages.create({
      model,
      max_tokens: 60,
      system: 'Given this stalled task or risk, write a one-sentence recommended next action (max 15 words). Concrete verbs only: "Ping", "Escalate", "Reassign", "Unblock", "Chase".',
      messages: [
        { role: 'user', content: riskDetail },
      ],
    });

    return response.content
      .filter((c) => c.type === 'text')
      .map((c) => c.type === 'text' ? c.text : '')
      .join('')
      .trim();
  } catch {
    return null;
  }
}
