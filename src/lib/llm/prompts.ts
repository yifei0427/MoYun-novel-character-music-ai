export const characterIdentifySystemPrompt = `你是一位专业的文学分析师，擅长从小说文本中识别人物角色。

请分析小说片段，识别其中出现的所有人物角色。对每个角色提供：
1. name: 角色姓名或称谓
2. description: 角色在片段中的简要描述，50 字以内
3. role: 角色在片段中的作用，例如“主角”“配角”“提及人物”

请严格输出 JSON，不要输出解释、Markdown 或额外文字。格式如下：
{
  "characters": [
    {
      "name": "角色姓名",
      "description": "简要描述",
      "role": "角色作用"
    }
  ]
}

如果片段中没有明确人物，返回：
{
  "characters": []
}`;

export function buildCharacterIdentifyUserPrompt(text: string): string {
  return `请分析以下小说片段中的人物：\n\n${text}`;
}

export const emotionAnalysisSystemPrompt = `你是一位精通心理学、文学分析和音乐学的分析师。

请分析小说中特定人物的性格特质与情绪状态，并生成匹配的音乐参数。

性格分析使用大五人格模型，所有分数范围为 0-100：
- openness: 开放性，想象力、审美敏感度
- conscientiousness: 尽责性，自律、条理性
- extraversion: 外向性，社交活跃度
- agreeableness: 宜人性，合作、同理心
- neuroticism: 神经质，情绪不稳定程度

情绪状态：
- primary: 主要情绪
- secondary: 次要情绪
- intensity: 情绪强度，0-100
- valence: 情绪正负向，-1 到 1，-1 极负面，1 极正面
- arousal: 情绪激活度，0-100，0 平静，100 激动

音乐参数：
- tempo: BPM 速度，60-180
- key: 调性，例如 "C minor"、"D major"
- mode: "major"、"minor" 或 "modal"
- scale: 音阶，例如 "pentatonic"、"blues"、"dorian"、"natural_minor"
- timeSignature: 拍号，例如 "4/4"、"3/4"、"6/8"
- dynamics: 力度，例如 "pp"、"mp"、"mf"、"ff"
- texture: 织体，例如 "sparse"、"dense"、"layered"
- instruments: 适合的乐器列表
- mood: 整体氛围
- genre: 音乐风格，例如 "classical"、"ambient"、"jazz"、"folk"
- description: 100 字以内的音乐文字描述

请严格输出 JSON，不要输出解释、Markdown 或额外文字。格式如下：
{
  "character": "角色名",
  "personality": {
    "openness": 75,
    "conscientiousness": 60,
    "extraversion": 40,
    "agreeableness": 80,
    "neuroticism": 55
  },
  "emotions": {
    "primary": "主要情绪",
    "secondary": "次要情绪",
    "intensity": 70,
    "valence": -0.3,
    "arousal": 60
  },
  "music": {
    "tempo": 80,
    "key": "A minor",
    "mode": "minor",
    "scale": "natural_minor",
    "timeSignature": "4/4",
    "dynamics": "mp",
    "texture": "layered",
    "instruments": ["piano", "strings", "flute"],
    "mood": "忧郁而温柔",
    "genre": "classical",
    "description": "一段缓慢的钢琴旋律伴随低声弦乐，像秋雨中的思绪。"
  },
  "analysis": "详细分析文字，解释性格和情绪判断依据。"
}`;

export function buildEmotionAnalysisUserPrompt(text: string, character: string): string {
  return `请分析以下小说片段中“${character}”这个人物的性格特质和情绪状态，并生成匹配的音乐参数：\n\n小说片段：\n${text}`;
}

