/**
 * DEV-only OpenAI-compatible provider for Skin Lab.
 * Credentials stay in localStorage — never commit, never ship to production UI.
 * Style tab uses this for multi-turn theme dialogue; this module is config + API only.
 */

export interface SkinLabAiProviderConfig {
  /** e.g. https://api.openai.com/v1 or https://xxx/v1 */
  baseURL: string;
  apiKey: string;
  model: string;
}

export interface SkinLabChatMessage {
  content: string;
  role: 'assistant' | 'system' | 'user';
}

const STORAGE_KEY = 'panda-dev-skin-lab-ai-provider';

const DEFAULT_CONFIG: SkinLabAiProviderConfig = {
  baseURL: 'https://api.openai.com/v1',
  apiKey: '',
  model: 'gpt-4o-mini',
};

function loadAiProviderConfig(): SkinLabAiProviderConfig {
  if (typeof localStorage === 'undefined') {
    return { ...DEFAULT_CONFIG };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CONFIG };
    const parsed = JSON.parse(raw) as Partial<SkinLabAiProviderConfig>;
    return {
      baseURL: (parsed.baseURL || DEFAULT_CONFIG.baseURL).replace(/\/$/, ''),
      apiKey: parsed.apiKey || '',
      model: parsed.model || DEFAULT_CONFIG.model,
    };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

function saveAiProviderConfig(config: SkinLabAiProviderConfig): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      baseURL: config.baseURL.replace(/\/$/, ''),
      apiKey: config.apiKey,
      model: config.model,
    }),
  );
}

function clearAiProviderConfig(): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
}

function chatCompletionsUrl(baseURL: string): string {
  const base = baseURL.replace(/\/$/, '');
  if (base.endsWith('/chat/completions')) return base;
  return `${base}/chat/completions`;
}

const SYSTEM_PROMPT = `You design Ant Design token themes for Panda Admin (soft-depth, not poster neon).
Return ONLY one JSON object (no markdown fences, no commentary):
{
  "algorithm": "default" | "dark",
  "token": {
    "colorPrimary": "#RRGGBB",
    "colorSuccess": "#RRGGBB",
    "colorWarning": "#RRGGBB",
    "colorError": "#RRGGBB",
    "colorInfo": "#RRGGBB",
    "colorTextBase": "#RRGGBB",
    "colorBgBase": "#RRGGBB",
    "borderRadius": number
  }
}

Palette discipline (inspired by careful product design, not AI defaults):
- Prefer muted, cohesive brands: primary saturation roughly 45–70%, not pure neon.
- AVOID the generic trap: near-black page + pure white inputs + single acid accent (#00FFFF / #39FF14 / electric pink).
- Dark themes: colorBgBase around #0B0F14–#12161E (not #000000); colorTextBase #E6EAF0 (not pure #FFFFFF).
- Light themes: warm or cool gray layouts (#F5F7FA / #F7F0E6 family), soft text (#1F2933), not pure black on pure white only.
- Success/warning/error should be softer and related to the mood — not default traffic-light pure hues unless requested.
- colorInfo may match colorPrimary; primary should still read clearly on both light and dark shells.
- Only use high-chroma neon when the user explicitly asks for 霓虹/neon/荧光/matrix.
- Cyber / night: deep navy-teal surfaces + restrained cyan brand (e.g. #38BDF8 / #22A6B3), not laser cyan on white fields.
- borderRadius typically 6–12 for soft-depth admin.
- Hex only #RGB or #RRGGBB.
- Multi-turn: treat later user messages as refinements of the previous theme JSON direction.
`;

function extractJsonObject(text: string): string {
  const trimmed = text.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = (fence?.[1] || trimmed).trim();
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start === -1 || end <= start) {
    throw new Error('模型未返回 JSON 对象，请换模型或重试');
  }
  return body.slice(start, end + 1);
}

function assertProvider(config: SkinLabAiProviderConfig): {
  apiKey: string;
  baseURL: string;
  model: string;
} {
  const baseURL = config.baseURL?.trim();
  const apiKey = config.apiKey?.trim();
  const model = config.model?.trim();
  if (!baseURL) throw new Error('请先在「供应商」页配置 Base URL');
  if (!apiKey) throw new Error('请先在「供应商」页配置 API Key');
  if (!model) throw new Error('请先在「供应商」页配置 Model');
  return { baseURL, apiKey, model };
}

/**
 * Multi-turn dialogue → Ant Design theme JSON.
 * `history` should be prior user/assistant turns (assistant may hold prior JSON).
 */
async function generateAntdThemeJsonFromChat(
  config: SkinLabAiProviderConfig,
  history: SkinLabChatMessage[],
  options?: { signal?: AbortSignal },
): Promise<string> {
  if (!import.meta.env.DEV) {
    throw new Error('AI provider is only available in development');
  }
  const { baseURL, apiKey, model } = assertProvider(config);
  const turns = history.filter(
    (m) => m.role !== 'system' && Boolean(m.content?.trim()),
  );
  if (turns.length === 0) {
    throw new Error('请输入风格描述');
  }

  const url = chatCompletionsUrl(baseURL);
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    signal: options?.signal,
    body: JSON.stringify({
      model,
      temperature: 0.6,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...turns.map((m) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content,
        })),
      ],
    }),
  });

  if (!response.ok) {
    const responseText = await response.text().catch(() => '');
    let detail = responseText.slice(0, 240);
    try {
      const errBody = JSON.parse(responseText);
      detail =
        errBody?.error?.message ||
        errBody?.message ||
        JSON.stringify(errBody).slice(0, 240);
    } catch {
      // 非 JSON 错误响应直接使用截断后的原文。
    }
    throw new Error(
      `AI 请求失败 (${response.status}): ${detail || response.statusText}`,
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content?.trim()) {
    throw new Error('模型返回空内容');
  }
  const jsonText = extractJsonObject(content);
  JSON.parse(jsonText);
  return jsonText;
}

/** Single-shot helper (style tab first message). */
async function generateAntdThemeJsonFromPrompt(
  config: SkinLabAiProviderConfig,
  stylePrompt: string,
  options?: { signal?: AbortSignal },
): Promise<string> {
  return generateAntdThemeJsonFromChat(
    config,
    [
      {
        role: 'user',
        content: `请根据风格描述生成 Ant Design 主题 token JSON。\n风格：${stylePrompt.trim()}`,
      },
    ],
    options,
  );
}

export {
  clearAiProviderConfig,
  DEFAULT_CONFIG,
  generateAntdThemeJsonFromChat,
  generateAntdThemeJsonFromPrompt,
  loadAiProviderConfig,
  saveAiProviderConfig,
  STORAGE_KEY,
};
