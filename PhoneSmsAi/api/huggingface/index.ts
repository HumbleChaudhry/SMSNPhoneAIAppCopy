import { createClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const huggingfaceApiKey = process.env.EXPO_PUBLIC_HUGGINGFACE_API_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { prompt, userId } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    // Call Hugging Face API
    const response = await fetch(
      "https://api-inference.huggingface.co/models/gpt2",
      {
        headers: { 
          Authorization: `Bearer ${huggingfaceApiKey}`,
          "Content-Type": "application/json"
        },
        method: "POST",
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            max_length: 100,
            temperature: 0.7,
            top_p: 0.9,
          }
        }),
      }
    );

    const result = await response.json();

    // Store the interaction in Supabase
    if (userId) {
      await supabase
        .from('ai_interactions')
        .insert([
          {
            user_id: userId,
            prompt: prompt,
            response: result[0].generated_text,
            model: 'huggingface-gpt2'
          }
        ]);
    }

    return res.status(200).json({ 
      response: result[0].generated_text 
    });

  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ 
      error: 'Failed to process request' 
    });
  }
} 