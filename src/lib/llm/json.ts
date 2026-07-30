export function extractJsonObject(content: string): unknown {
  const trimmed = content.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const source = fenced?.[1]?.trim() ?? trimmed;
  const match = source.match(/\{[\s\S]*\}/);

  if (!match) {
    throw new Error('模型返回中没有找到 JSON 对象');
  }

  return JSON.parse(match[0]);
}

