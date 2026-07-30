export interface LlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface InvokeOptions {
  temperature?: number;
  model?: string;
}

type Provider = 'doubao' | 'deepseek';

function getPrimaryProvider(): Provider {
  const provider = process.env.PRIMARY_LLM_PROVIDER?.toLowerCase() || 'doubao';
  return provider === 'deepseek' ? 'deepseek' : 'doubao';
}

function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`缺少环境变量 ${name}`);
  }

  return value;
}

export async function invokePrimaryLlm(
  messages: LlmMessage[],
  options: InvokeOptions = {},
): Promise<string> {
  const provider = getPrimaryProvider();

  if (provider === 'deepseek') {
    return invokeDeepSeek(messages, options);
  }

  return invokeDoubao(messages, options);
}

async function invokeDoubao(
  messages: LlmMessage[],
  options: InvokeOptions,
): Promise<string> {
  const apiKey = requireEnv('DOUBAO_API_KEY');
  const url =
    process.env.DOUBAO_RESPONSES_URL ||
    `${process.env.DOUBAO_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3'}/responses`;
  const model =
    options.model ||
    process.env.PRIMARY_LLM_MODEL ||
    process.env.DOUBAO_MODEL ||
    'character_analysis';

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      input: messages.map((message) => ({
        role: message.role,
        content: [
          {
            type: 'input_text',
            text: message.content,
          },
        ],
      })),
      temperature: options.temperature,
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(getApiErrorMessage(data, `豆包模型调用失败：${response.status}`));
  }

  return extractTextFromDoubaoResponse(data);
}

async function invokeDeepSeek(
  messages: LlmMessage[],
  options: InvokeOptions,
): Promise<string> {
  const apiKey = requireEnv('DEEPSEEK_API_KEY');
  const url = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/chat/completions';
  const model =
  options.model ||
  process.env.DEEPSEEK_MODEL ||
  'CharacterAnalysis';

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: options.temperature,
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(getApiErrorMessage(data, `DeepSeek 模型调用失败：${response.status}`));
  }

  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string') {
    throw new Error('DeepSeek 返回中没有可用文本');
  }

  return content;
}

function extractTextFromDoubaoResponse(data: unknown): string {
  if (!data || typeof data !== 'object') {
    throw new Error('豆包返回格式无效');
  }

  const response = data as {
    output_text?: unknown;
    output?: Array<{
      content?: Array<{
        text?: unknown;
      }>;
    }>;
  };

  if (typeof response.output_text === 'string') {
    return response.output_text;
  }

  const text = response.output
    ?.flatMap((item) => item.content ?? [])
    .map((content) => content.text)
    .filter((value): value is string => typeof value === 'string')
    .join('\n');

  if (text) {
    return text;
  }

  throw new Error('豆包返回中没有可用文本');
}

function getApiErrorMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== 'object') {
    return fallback;
  }

  const payload = data as {
    error?: { message?: unknown };
    message?: unknown;
  };

  if (typeof payload.error?.message === 'string') {
    return payload.error.message;
  }

  return typeof payload.message === 'string' ? payload.message : fallback;
}

