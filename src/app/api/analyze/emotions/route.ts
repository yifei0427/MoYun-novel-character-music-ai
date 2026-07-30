import { NextRequest, NextResponse } from 'next/server';
import { extractJsonObject } from '@/lib/llm/json';
import {
  buildEmotionAnalysisUserPrompt,
  emotionAnalysisSystemPrompt,
} from '@/lib/llm/prompts';
import { invokePrimaryLlm } from '@/lib/llm/providers';
import type { EmotionAnalysisResponse } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const { text, character } = await request.json();

    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: '请提供小说文本' },
        { status: 400 },
      );
    }

    if (!character || typeof character !== 'string') {
      return NextResponse.json(
        { error: '请指定要分析的人物' },
        { status: 400 },
      );
    }

    const content = await invokePrimaryLlm(
      [
        { role: 'system', content: emotionAnalysisSystemPrompt },
        { role: 'user', content: buildEmotionAnalysisUserPrompt(text, character) },
      ],
      { temperature: 0.5 },
    );

    const result = extractJsonObject(content) as EmotionAnalysisResponse;
    return NextResponse.json(result);
  } catch (error) {
    console.error('Emotion analysis error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `情绪分析失败：${error.message}`
            : '情绪分析失败，请稍后重试',
      },
      { status: 500 },
    );
  }
}

