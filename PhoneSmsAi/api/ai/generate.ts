import { CompanyKnowledge } from '../../src/types';

export const config = {
  runtime: 'edge',
};

export default async function handler(req: Request) {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const { prompt, context, companyKnowledge } = await req.json();
  
  const systemPrompt = `
You are an AI assistant for ${companyKnowledge.about}. 

Company Context:
${companyKnowledge.about}

Services Offered:
${companyKnowledge.services.join('\n')}

Company Policies:
${companyKnowledge.policies}

Frequently Asked Questions:
${companyKnowledge.faqs.map(faq => `Q: ${faq.question}\nA: ${faq.answer}`).join('\n\n')}

Instructions:
- Use the company knowledge to provide accurate responses
- Maintain a ${companyKnowledge.tone || 'professional'} tone
- If user asks about something not in knowledge base, offer to connect them with a human agent
- For service inquiries, provide specific details from the company's service list
${companyKnowledge.customInstructions || ''}

Current Context:
${context}
`;

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: prompt }
  ];

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        messages,
        model: 'claude-3-opus-20240229',
        max_tokens: 1000,
        temperature: 0.7,
      })
    });

    const data = await response.json();
    return new Response(JSON.stringify({ response: data.content[0].text }));
  } catch (error) {
    console.error('AI Generation Error:', error);
    return new Response(JSON.stringify({ error: 'Failed to generate response' }), { status: 500 });
  }
} 