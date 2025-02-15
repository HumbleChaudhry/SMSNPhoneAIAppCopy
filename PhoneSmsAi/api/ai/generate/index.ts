import { NextResponse } from 'next/server';
import { CloudAIService } from '../../ai/cloudAI';

export async function POST(req: Request) {
  try {
    const { prompt, messageType, context } = await req.json();
    console.log('AI Generate Request:', { prompt, messageType, context });

    if (!prompt) {
      return NextResponse.json({ error: 'No prompt provided' }, { status: 400 });
    }

    const cloudAI = new CloudAIService();
    const response = await cloudAI.generateResponse(prompt);
    console.log('AI Response:', response);

    return NextResponse.json({ response });
  } catch (error) {
    console.error('AI Generation Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
} 