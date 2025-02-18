import { NextResponse } from 'next/server';
import { OpenAI } from 'openai';
import { CloudAIService } from '../../../src/services/ai/cloudAI';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export async function POST(req: Request) {
  try {
    const { prompt } = await req.json();
    
    // Try AI generation first
    try {
      const cloudAI = new CloudAIService();
      const response = await cloudAI.generateResponse(prompt);
      return NextResponse.json({ response, needsHuman: false });
    } catch (error) {
      // If AI fails validation, flag for human attention
      return NextResponse.json({ 
        error: 'Needs human review',
        needsHuman: true 
      }, { status: 422 });
    }
  } catch (error) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
} 