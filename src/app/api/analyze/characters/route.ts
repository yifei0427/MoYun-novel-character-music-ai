import { NextRequest, NextResponse } from 'next/server';
import { extractJsonObject } from '@/lib/llm/json';
import {
  buildCharacterIdentifyUserPrompt,
  characterIdentifySystemPrompt,
} from '@/lib/llm/prompts';
import { invokePrimaryLlm } from '@/lib/llm/providers';
import type { CharacterIdentifyResponse } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();

    if (!text || typeof text !== 'string' || text.trim().length < 10) {
      return NextResponse.json(
        { error: '请提供至少 10 个字符的小说片段' },
        { status: 400 },
      );
    }

    const content = await invokePrimaryLlm(
      [
        { role: 'system', content: characterIdentifySystemPrompt },
        { role: 'user', content: buildCharacterIdentifyUserPrompt(text) },
      ],
      { temperature: 0.3 },
    );

    const result = extractJsonObject(content) as CharacterIdentifyResponse;
    return NextResponse.json(result);
  } catch (error) {
    console.error('Character identification error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `人物识别失败：${error.message}`
            : '人物识别失败，请稍后重试',
      },
      { status: 500 },
    );
  }
}

