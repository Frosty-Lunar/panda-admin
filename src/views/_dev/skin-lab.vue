<script lang="ts" setup>
/**
 * DEV-only Skin Lab — standalone, no login, no admin chrome.
 * Left: recipe controls · Right: shadcn-vue component showcase.
 */
import type { SkinRecipe } from '@panda/skins';

import type {
  SkinLabAiProviderConfig,
  SkinLabChatMessage,
} from './skin-lab-ai-provider';

import { computed, reactive, ref } from 'vue';

import { updatePreferences, usePreferences } from '@panda/preferences';
import {
  emitRecipeJson,
  listSkins,
  recipeFromAntdAiJson,
  recipeFromPrompt,
  slugifyId,
} from '@panda/skins';

import {
  Check,
  ChevronRight,
  CircleAlert,
  CircleX,
  Eye,
  EyeOff,
  LoaderCircle,
  Plus,
} from '@panda-core/icons';
import {
  Alert,
  AlertDescription,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  DatePicker,
  Input,
  Label,
  message,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Progress,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
  Switch,
  Textarea,
  ToggleGroup,
  ToggleGroupItem,
} from '@panda-core/shadcn-ui';

import {
  activeSkinRef,
  clearSkinPreview,
  factorySkin,
  isPreviewingSkin,
  previewRegisteredSkin,
  previewSkinRecipe,
} from '#/active-skin';

import {
  clearAiProviderConfig,
  generateAntdThemeJsonFromChat,
  loadAiProviderConfig,
  saveAiProviderConfig,
} from './skin-lab-ai-provider';

defineOptions({ name: 'DevSkinLab' });

const { isDark } = usePreferences();

const stylePrompt = ref('桃花源，温暖米白，柔和圆角，浅棕描边');
const antdJsonPlaceholder = '{ "algorithm": "dark", "token": { ... } }';
const antdJson = ref(`{
  "algorithm": "default",
  "token": {
    "colorPrimary": "#8B6914",
    "colorSuccess": "#52c41a",
    "colorWarning": "#d4a017",
    "colorError": "#c75450",
    "colorInfo": "#8B6914",
    "colorTextBase": "#3d3429",
    "colorBgBase": "#f7f0e6",
    "borderRadius": 10
  }
}`);
const themeName = ref('实验室预览');

function themeIds() {
  const name = themeName.value.trim() || '实验室预览';
  return { id: slugifyId(name), label: name };
}
const lastRecipe = ref<null | SkinRecipe>(null);
const lastError = ref('');
const builtinId = ref(factorySkin.id);
const controlTab = ref<string>('prompt');
const controlTabs = [
  { label: '风格', value: 'prompt' },
  { label: 'AI JSON', value: 'json' },
  { label: '供应商', value: 'provider' },
  { label: '内置', value: 'builtin' },
];
/** 演示用色板：换掉原生取色器，全部走 shadcn 的 Popover + 色块 */
const SWATCHES = [
  '#1677FF',
  '#8B6914',
  '#52C41A',
  '#D4A017',
  '#C75450',
  '#722ED1',
  '#13C2C2',
  '#EB2F96',
  '#FA8C16',
  '#5B8FF9',
  '#262626',
  '#F5F5F5',
];
const demoSegments: Array<{ label: string; value: string }> = [
  { label: '每日', value: 'daily' },
  { label: '每周', value: 'weekly' },
  { label: '每月', value: 'monthly' },
];
const aiLoading = ref(false);
const showApiKey = ref(false);
const chatDraft = ref('');
const chatLog = ref<SkinLabChatMessage[]>([]);

const aiProvider = reactive<SkinLabAiProviderConfig>(loadAiProviderConfig());

const showcase = ref({
  text: '',
  select: undefined as string | undefined,
  multiSelect: undefined as string | undefined,
  multi: ['apple', 'banana'] as string[],
  color: '#1677FF',
  date: undefined as any,
  progress: 60,
  slider: 36,
  sliderArr: [36],
  step: 1,
  on: true,
  fruits: ['apple'] as string[],
  radio: 'apple',
  segment: 'daily',
  abc: 'A',
});

const fruitOptions = [
  { label: '苹果', value: 'apple' },
  { label: '香蕉', value: 'banana' },
  { label: '橘子', value: 'orange' },
];

function fruitLabel(value: string) {
  return fruitOptions.find((item) => item.value === value)?.label ?? value;
}

function addFruit() {
  if (!showcase.value.multi.includes('banana')) {
    showcase.value.multi = [...showcase.value.multi, 'banana'];
  }
}

function removeFruit(value: string) {
  showcase.value.multi = showcase.value.multi.filter((item) => item !== value);
}

function toggleFruit(value: string, checked: 'indeterminate' | boolean) {
  const next = new Set(showcase.value.fruits);
  if (checked === true) {
    next.add(value);
  } else {
    next.delete(value);
  }
  showcase.value.fruits = [...next];
}

const builtins = computed(() =>
  listSkins().map((s) => ({ label: `${s.label} (${s.id})`, value: s.id })),
);

const activeMeta = computed(() => {
  const p = activeSkinRef.value;
  return {
    id: p?.id,
    label: p?.label,
    source: p?.source,
    primary: p?.antd?.token?.colorPrimary || '#1677FF',
    previewing: isPreviewingSkin(),
    factory: factorySkin.id,
    hasChrome: Boolean(p?.chromeCss),
    hasCssVars: Boolean(p?.cssVars && Object.keys(p.cssVars).length > 0),
    components: Object.keys(p?.antd?.components || {}).length,
  };
});

const recipePreview = computed(() =>
  lastRecipe.value ? emitRecipeJson(lastRecipe.value) : '',
);

const aiReady = computed(
  () =>
    Boolean(aiProvider.baseURL?.trim()) &&
    Boolean(aiProvider.apiKey?.trim()) &&
    Boolean(aiProvider.model?.trim()),
);

function toggleDark() {
  updatePreferences({
    theme: { mode: isDark.value ? 'light' : 'dark' },
  });
}

function runFromPrompt() {
  lastError.value = '';
  try {
    const { id, label } = themeIds();
    const recipe = recipeFromPrompt(stylePrompt.value, {
      id,
      source: 'ai',
    });
    recipe.label = label;
    lastRecipe.value = recipe;
    previewSkinRecipe(recipe);
    message.success(`已预览 ${recipe.id}`);
  } catch (error) {
    lastError.value = error instanceof Error ? error.message : String(error);
    message.error(lastError.value);
  }
}

function runFromAntdJson() {
  lastError.value = '';
  try {
    const { id, label } = themeIds();
    const recipe = recipeFromAntdAiJson(antdJson.value, {
      id,
      label,
      prompt: stylePrompt.value || 'Ant Design AI 主题',
    });
    lastRecipe.value = recipe;
    previewSkinRecipe(recipe);
    message.success(`已从 AI JSON 预览 ${recipe.id}`);
  } catch (error) {
    lastError.value = error instanceof Error ? error.message : String(error);
    message.error(lastError.value);
  }
}

function persistAiProviderQuiet() {
  saveAiProviderConfig({
    baseURL: aiProvider.baseURL.trim(),
    apiKey: aiProvider.apiKey.trim(),
    model: aiProvider.model.trim(),
  });
}

function persistAiProvider() {
  persistAiProviderQuiet();
  message.success('AI 供应商已保存到本机 localStorage（仅 DEV）');
}

function wipeAiProvider() {
  clearAiProviderConfig();
  const fresh = loadAiProviderConfig();
  aiProvider.baseURL = fresh.baseURL;
  aiProvider.apiKey = fresh.apiKey;
  aiProvider.model = fresh.model;
  message.info('已清除本机 AI 供应商配置');
}

function applyJsonTheme(jsonText: string, promptForRecipe: string) {
  antdJson.value = JSON.stringify(JSON.parse(jsonText), null, 2);
  const { id, label } = themeIds();
  const recipe = recipeFromAntdAiJson(jsonText, {
    id,
    label,
    prompt: promptForRecipe,
  });
  lastRecipe.value = recipe;
  previewSkinRecipe(recipe);
  return recipe;
}

async function sendStyleChat() {
  lastError.value = '';
  const text = chatDraft.value.trim() || stylePrompt.value.trim();
  if (!text) {
    message.warning('请输入风格描述或继续对话');
    return;
  }
  if (!aiReady.value) {
    message.warning('请先在「供应商」页配置 Base / Model / Key');
    controlTab.value = 'provider';
    return;
  }

  const userMsg: SkinLabChatMessage = {
    role: 'user',
    content:
      text.includes('生成') || text.includes('主题')
        ? text
        : `请根据风格描述生成 Ant Design 主题 token JSON。\n风格：${text}`,
  };
  chatLog.value = [...chatLog.value, userMsg];
  chatDraft.value = '';
  stylePrompt.value = text;
  aiLoading.value = true;

  try {
    persistAiProviderQuiet();
    const history = chatLog.value.filter((m) => m.role !== 'system');
    const jsonText = await generateAntdThemeJsonFromChat(
      {
        baseURL: aiProvider.baseURL.trim(),
        apiKey: aiProvider.apiKey.trim(),
        model: aiProvider.model.trim(),
      },
      history,
    );
    const recipe = applyJsonTheme(jsonText, text);
    chatLog.value = [
      ...chatLog.value,
      {
        role: 'assistant',
        content: jsonText,
      },
    ];
    message.success(`AI 已生成并预览 ${recipe.id}`);
  } catch (error) {
    lastError.value = error instanceof Error ? error.message : String(error);
    message.error(lastError.value);
    chatLog.value = chatLog.value.slice(0, -1);
    chatDraft.value = text;
  } finally {
    aiLoading.value = false;
  }
}

function clearStyleChat() {
  chatLog.value = [];
  chatDraft.value = '';
  message.info('已清空对话（供应商配置保留）');
}

function applyBuiltin() {
  lastError.value = '';
  try {
    previewRegisteredSkin(builtinId.value);
    lastRecipe.value = null;
    message.success(`已切换内置 ${builtinId.value}`);
  } catch (error) {
    lastError.value = error instanceof Error ? error.message : String(error);
    message.error(lastError.value);
  }
}

function resetPreview() {
  clearSkinPreview();
  lastRecipe.value = null;
  message.info(`已恢复出厂 ${factorySkin.id}`);
}

async function copyRecipeTs() {
  if (!lastRecipe.value) {
    message.warning('请先生成 recipe');
    return;
  }
  const r = lastRecipe.value;
  const camel = r.id.replaceAll(/-([a-z])/g, (_: string, c: string) =>
    c.toUpperCase(),
  );
  const ts = `import type { SkinRecipe } from '../recipe/types';

/** DEV lab export — register in packs/from-recipes.ts for permanent ship */
const ${camel}Recipe: SkinRecipe = ${emitRecipeJson(r)};

export { ${camel}Recipe };
`;
  await navigator.clipboard.writeText(ts);
  message.success('已复制 recipe TS');
}
</script>

<template>
  <div class="skin-lab-root">
    <header class="skin-lab-header">
      <div class="skin-lab-brand">
        <span
          class="skin-lab-dot"
          :style="{ background: activeMeta.primary }"
        ></span>
        <div>
          <div class="skin-lab-title">皮肤实验室 · Skin Lab</div>
          <div class="skin-lab-sub">
            DEV only · 免登录 · 无业务框架 · 仅组件预览
          </div>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <Badge :variant="activeMeta.previewing ? 'secondary' : 'outline'">
          {{ activeMeta.previewing ? 'preview' : 'factory' }}
        </Badge>
        <Badge variant="outline">{{ activeMeta.label || activeMeta.id }}</Badge>
        <Button size="sm" variant="outline" @click="toggleDark">
          {{ isDark ? '浅色' : '暗色' }}
        </Button>
        <Button size="sm" variant="destructive" @click="resetPreview">
恢复出厂
</Button>
      </div>
    </header>

    <div class="skin-lab-body">
      <aside class="skin-lab-aside">
        <ToggleGroup
          v-model="controlTab"
          class="mb-3 w-full"
          size="sm"
          type="single"
          variant="outline"
        >
          <ToggleGroupItem
            v-for="tab in controlTabs"
            :key="tab.value"
            :value="tab.value"
            class="h-8 flex-1 text-xs data-[state=on]:border-primary data-[state=on]:bg-primary/10 data-[state=on]:text-primary"
          >
            {{ tab.label }}
          </ToggleGroupItem>
        </ToggleGroup>

        <div class="skin-lab-fields">
          <Label class="mb-1 block text-xs text-muted-foreground">主题</Label>
          <Input
            v-model="themeName"
            class="h-8"
            placeholder="例如：桃花源 / 赛博霓虹"
          />
        </div>

        <template v-if="controlTab === 'prompt'">
          <p class="skin-lab-hint">
            对话生成主题（用「供应商」里配置的 OpenAI 兼容接口）· 也可本地启发式
          </p>
          <div v-if="chatLog.length" class="skin-lab-chat">
            <div
              v-for="(msg, idx) in chatLog"
              :key="idx"
              class="skin-lab-chat-msg"
              :class="msg.role === 'user' ? 'is-user' : 'is-ai'"
            >
              <div class="skin-lab-chat-role">
                {{ msg.role === 'user' ? '你' : 'AI' }}
              </div>
              <pre class="skin-lab-chat-body">{{ msg.content }}</pre>
            </div>
          </div>
          <Textarea
            v-model="chatDraft"
            class="mt-2"
            placeholder="例如：做一套桃花源暖色后台 / 再偏暗一点、主色淡一些"
            :rows="4"
            @keydown.ctrl.enter.prevent="sendStyleChat"
          />
          <div class="mt-3 flex flex-col gap-2">
            <Button
              class="w-full"
              :disabled="aiLoading"
              @click="sendStyleChat"
            >
              <LoaderCircle v-if="aiLoading" class="size-4 animate-spin" />
              {{
                aiReady
                  ? '发送对话 · AI 生成并预览'
                  : '发送对话（请先配置供应商）'
              }}
            </Button>
            <Button class="w-full" variant="outline" @click="runFromPrompt">
              本地启发式生成（不联网）
            </Button>
            <Button
              v-if="chatLog.length"
              class="w-full"
              size="sm"
              variant="ghost"
              @click="clearStyleChat"
            >
              清空对话
            </Button>
          </div>
          <Alert v-if="!aiReady" class="mt-3">
            <CircleAlert />
            <AlertDescription>
              尚未配置 AI 供应商。到「供应商」页填写 Base / Model / Key
              后即可对话生成。
            </AlertDescription>
          </Alert>
          <p v-else class="skin-lab-hint mt-2">
            已配置 {{ aiProvider.model }} · Ctrl+Enter 发送 · 多轮会带着上文微调
          </p>
        </template>

        <template v-else-if="controlTab === 'json'">
          <p class="skin-lab-hint">粘贴 ant.design「AI 生成主题」导出 JSON</p>
          <Textarea
            v-model="antdJson"
            class="skin-lab-mono"
            :placeholder="antdJsonPlaceholder"
            :rows="14"
          />
          <Button class="mt-3 w-full" @click="runFromAntdJson">
            从 JSON 预览
          </Button>
        </template>

        <template v-else-if="controlTab === 'provider'">
          <p class="skin-lab-hint">
            仅配置供应商 · 生成请回「风格」对话 · Key 只存本机 localStorage
          </p>
          <div class="mt-2 flex flex-col gap-2">
            <div class="flex items-center gap-2">
              <span class="w-12 shrink-0 text-xs text-muted-foreground">Base</span>
              <Input
                v-model="aiProvider.baseURL"
                class="h-8"
                placeholder="https://api.openai.com/v1"
              />
            </div>
            <div class="flex items-center gap-2">
              <span class="w-12 shrink-0 text-xs text-muted-foreground">Model</span>
              <Input
                v-model="aiProvider.model"
                class="h-8"
                placeholder="gpt-4o-mini"
              />
            </div>
            <div class="flex items-center gap-2">
              <span class="w-12 shrink-0 text-xs text-muted-foreground">Key</span>
              <Input
                v-model="aiProvider.apiKey"
                class="h-8"
                placeholder="sk-..."
                :type="showApiKey ? 'text' : 'password'"
              />
              <Button
                size="icon-xs"
                :title="showApiKey ? '隐藏' : '显示'"
                variant="ghost"
                @click="showApiKey = !showApiKey"
              >
                <Eye v-if="!showApiKey" />
                <EyeOff v-else />
              </Button>
            </div>
          </div>
          <div class="mt-3 flex flex-col gap-2">
            <Button class="w-full" @click="persistAiProvider">
              保存供应商到本机
            </Button>
            <Button
              class="w-full"
              size="sm"
              variant="destructive"
              @click="wipeAiProvider"
            >
              清除本机 Key
            </Button>
            <Button
              class="w-full"
              size="sm"
              variant="outline"
              :disabled="!aiReady"
              @click="controlTab = 'prompt'"
            >
              去「风格」对话生成
            </Button>
          </div>
          <Alert class="mt-3">
            <CircleAlert />
            <AlertDescription>
              OpenAI 兼容 / 代理 / 本地网关。Base 填到 /v1。风格页多轮对话会带上文。
            </AlertDescription>
          </Alert>
          <Badge
            v-if="aiReady"
            class="mt-2"
            variant="secondary"
            >
已配置可用
</Badge>
          <Badge v-else class="mt-2" variant="outline">未配置完整</Badge>
        </template>

        <template v-else>
          <p class="skin-lab-hint">切换已注册皮肤包（会话级）</p>
          <Select v-model="builtinId">
            <SelectTrigger class="h-8 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="item in builtins"
                :key="item.value"
                :value="item.value"
              >
                {{ item.label }}
              </SelectItem>
            </SelectContent>
          </Select>
          <Button class="mt-3 w-full" @click="applyBuiltin">
            切换内置皮肤
          </Button>
        </template>

        <Alert v-if="lastError" class="mt-3" variant="destructive">
          <CircleAlert />
          <AlertDescription>{{ lastError }}</AlertDescription>
        </Alert>

        <Card class="mt-4 gap-2 py-3">
          <CardHeader class="px-3">
            <CardTitle class="text-sm">soft-depth 检查</CardTitle>
          </CardHeader>
          <CardContent class="px-3">
            <div class="skin-lab-meta">
              <div>
                primary
                <code>{{ activeMeta.primary }}</code>
              </div>
              <div class="flex items-center gap-2">
                chromeCss
                <Badge :variant="activeMeta.hasChrome ? 'secondary' : 'destructive'">
                  {{ activeMeta.hasChrome ? 'yes' : 'no' }}
                </Badge>
              </div>
              <div class="flex items-center gap-2">
                cssVars
                <Badge :variant="activeMeta.hasCssVars ? 'secondary' : 'destructive'">
                  {{ activeMeta.hasCssVars ? 'yes' : 'no' }}
                </Badge>
              </div>
              <div class="flex items-center gap-2">
                components
                <Badge :variant="activeMeta.components >= 12 ? 'secondary' : 'outline'">
                  {{ activeMeta.components }}
                </Badge>
              </div>
              <div class="text-xs opacity-70">
                factory: {{ activeMeta.factory }}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card v-if="lastRecipe" class="mt-3 gap-2 py-3">
          <CardHeader class="px-3">
            <CardTitle class="text-sm">Recipe 导出</CardTitle>
          </CardHeader>
          <CardContent class="px-3">
            <Textarea
              class="skin-lab-mono"
              :model-value="recipePreview"
              readonly
              :rows="8"
            />
            <Button
              class="mt-2 w-full"
              size="sm"
              variant="outline"
              @click="copyRecipeTs"
            >
              复制 recipe TS
            </Button>
          </CardContent>
        </Card>
      </aside>

      <main class="skin-lab-main">
        <div class="skin-lab-stage">
          <Card class="skin-lab-showcase">
            <CardContent class="pt-4">
              <div class="showcase-stack">
                <Input v-model="showcase.text" placeholder="信息内容展示" />

                <div class="showcase-row">
                  <Select v-model="showcase.select">
                    <SelectTrigger class="min-w-[140px]">
                      <SelectValue placeholder="下拉菜单" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">选项一</SelectItem>
                      <SelectItem value="2">选项二</SelectItem>
                    </SelectContent>
                  </Select>

                  <Popover>
                    <PopoverTrigger as-child>
                      <Button class="gap-2" variant="outline">
                        <span
                          class="size-4 rounded-sm border border-border"
                          :style="{ background: showcase.color }"
                        ></span>
                        <span class="font-mono text-xs">{{ showcase.color }}</span>
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="start" class="w-56 p-3">
                      <div class="grid grid-cols-6 gap-1.5">
                        <button
                          v-for="swatch in SWATCHES"
                          :key="swatch"
                          type="button"
                          class="flex size-7 items-center justify-center rounded-md border border-border/60 transition-transform hover:scale-110"
                          :style="{ background: swatch }"
                          :aria-label="swatch"
                          @click="showcase.color = swatch"
                        >
                          <Check
                            v-if="showcase.color === swatch"
                            class="size-3.5 text-white drop-shadow"
                          />
                        </button>
                      </div>
                      <Input
                        v-model="showcase.color"
                        class="mt-2 h-8 font-mono text-xs"
                        placeholder="#1677FF"
                      />
                    </PopoverContent>
                  </Popover>

                  <Select
                    v-model="showcase.multiSelect"
                    class="flex-1"
                  >
                    <SelectTrigger class="min-w-[160px]">
                      <SelectValue placeholder="单选标签面" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem
                        v-for="opt in fruitOptions"
                        :key="opt.value"
                        :value="opt.value"
                      >
                        {{ opt.label }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div class="showcase-row">
                  <DatePicker
                    v-model="showcase.date"
                    class="min-w-[170px]"
                    placeholder="请选择日期"
                  />
                  <div class="flex flex-1 flex-wrap items-center gap-1.5">
                    <Badge
                      v-for="fruit in showcase.multi"
                      :key="fruit"
                      class="gap-1"
                      variant="secondary"
                    >
                      {{ fruitLabel(fruit) }}
                      <button
                        type="button"
                        class="cursor-pointer opacity-60 hover:opacity-100"
                        :aria-label="`移除 ${fruitLabel(fruit)}`"
                        @click="removeFruit(fruit)"
                      >
                        <CircleX class="size-3" />
                      </button>
                    </Badge>
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      title="添加香蕉"
                      @click="addFruit"
                    >
                      <Plus />
                    </Button>
                  </div>
                </div>

                <div>
                  <div class="mb-1.5 flex items-center justify-between text-xs">
                    <span class="text-muted-foreground">Progress</span>
                    <span class="tabular-nums">{{ showcase.progress }}%</span>
                  </div>
                  <Progress v-model="showcase.progress" :max="100" />
                </div>

                <!-- 步骤条（原生实现，用于观察皮肤对边界/主色的处理） -->
                <div class="flex items-center gap-2">
                  <template v-for="(step, idx) in ['已完成', '进行中', '等待中']" :key="step">
                    <div class="flex items-center gap-1.5">
                      <span
                        class="flex size-6 items-center justify-center rounded-full border text-xs font-medium"
                        :class="
                          idx <= showcase.step
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border text-muted-foreground'
                        "
                      >
                        {{ idx + 1 }}
                      </span>
                      <span
                        class="text-xs"
                        :class="
                          idx <= showcase.step
                            ? 'text-foreground'
                            : 'text-muted-foreground'
                        "
                        >{{ step }}</span>
                    </div>
                    <div
                      v-if="idx < 2"
                      class="h-px flex-1"
                      :class="
                        idx < showcase.step ? 'bg-primary' : 'bg-border'
                      "
                    ></div>
                  </template>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    title="下一步"
                    @click="showcase.step = (showcase.step + 1) % 3"
                  >
                    <ChevronRight />
                  </Button>
                </div>

                <Slider v-model="showcase.sliderArr" :max="100" :step="1" />

                <div class="flex flex-wrap items-center gap-2">
                  <Button>主要按钮</Button>
                  <Button variant="destructive">危险按钮</Button>
                  <Button variant="outline">默认按钮</Button>
                  <Button variant="outline" class="border-dashed">虚线按钮</Button>
                </div>

                <div class="showcase-row showcase-align">
                  <Switch v-model="showcase.on" />
                  <div class="flex flex-wrap items-center gap-3">
                    <Label
                      v-for="opt in fruitOptions"
                      :key="opt.value"
                      class="gap-1.5 text-sm font-normal"
                    >
                      <Checkbox
                        :model-value="showcase.fruits.includes(opt.value)"
                        @update:model-value="
                          (checked) => toggleFruit(opt.value, checked)
                        "
                      />
                      {{ opt.label }}
                    </Label>
                  </div>
                  <RadioGroup v-model="showcase.radio" class="flex gap-3">
                    <Label
                      v-for="opt in fruitOptions"
                      :key="opt.value"
                      class="gap-1.5 text-sm font-normal"
                    >
                      <RadioGroupItem :value="opt.value" />
                      {{ opt.label }}
                    </Label>
                  </RadioGroup>
                </div>

                <div class="showcase-row">
                  <ToggleGroup v-model="showcase.abc" type="single">
                    <ToggleGroupItem
                      v-for="letter in ['A', 'B', 'C']"
                      :key="letter"
                      :value="letter"
                      class="size-8"
                    >
                      {{ letter }}
                    </ToggleGroupItem>
                  </ToggleGroup>
                  <ToggleGroup v-model="showcase.segment" type="single">
                    <ToggleGroupItem
                      v-for="item in demoSegments"
                      :key="item.value"
                      :value="item.value"
                      class="h-8 px-3"
                    >
                      {{ item.label }}
                    </ToggleGroupItem>
                  </ToggleGroup>
                </div>
              </div>
            </CardContent>
          </Card>

          <p class="skin-lab-footnote">
            对照皮肤 token 预览区 · 改左侧 token 即时看组件表现 · 不进客户菜单
          </p>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
.skin-lab-root {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  color: hsl(var(--foreground));
  background:
    radial-gradient(
      1200px 600px at 10% -10%,
      color-mix(in srgb, var(--primary-hex, #1677ff) 12%, transparent),
      transparent 60%
    ),
    hsl(var(--background));
}

.skin-lab-header {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  background: color-mix(in srgb, hsl(var(--background)) 88%, transparent);
  border-bottom: 1px solid hsl(var(--border));
  backdrop-filter: blur(10px);
}

.skin-lab-brand {
  display: flex;
  gap: 12px;
  align-items: center;
}

.skin-lab-dot {
  width: 12px;
  height: 12px;
  border-radius: 999px;
  box-shadow: 0 0 0 3px hsl(var(--primary) / 25%);
}

.skin-lab-title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.2;
}

.skin-lab-sub {
  margin-top: 2px;
  font-size: 12px;
  opacity: 0.65;
}

.skin-lab-body {
  display: grid;
  flex: 1;
  grid-template-columns: minmax(300px, 380px) 1fr;
  min-height: 0;
}

.skin-lab-aside {
  position: sticky;
  top: 64px;
  align-self: start;
  max-height: calc(100vh - 64px);
  padding: 16px;
  overflow: auto;
  background: color-mix(in srgb, hsl(var(--background)) 70%, transparent);
  border-right: 1px solid hsl(var(--border));
}

.skin-lab-hint {
  margin: 12px 0 8px;
  font-size: 12px;
  opacity: 0.7;
}

.skin-lab-fields {
  margin-bottom: 8px;
}

.skin-lab-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
}

.skin-lab-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12px;
}

.skin-lab-meta code {
  margin-left: 6px;
  font-size: 11px;
}

.skin-lab-main {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 32px 24px 48px;
  overflow: auto;
}

.skin-lab-stage {
  width: min(720px, 100%);
}

.skin-lab-showcase {
  border-radius: 16px !important;
  box-shadow:
    0 1px 2px color-mix(in srgb, #000 4%, transparent),
    0 12px 40px color-mix(in srgb, #000 6%, transparent);
}

.showcase-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 8px 4px;
}

.showcase-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.showcase-align {
  align-items: center;
}

.skin-lab-footnote {
  margin-top: 16px;
  font-size: 12px;
  text-align: center;
  opacity: 0.55;
}

.w-full {
  width: 100%;
}

.mb-3 {
  margin-bottom: 12px;
}

.mt-2 {
  margin-top: 8px;
}

.mt-3 {
  margin-top: 12px;
}

.mt-4 {
  margin-top: 16px;
}

@media (max-width: 960px) {
  .skin-lab-body {
    grid-template-columns: 1fr;
  }

  .skin-lab-aside {
    position: static;
    max-height: none;
    border-right: none;
    border-bottom: 1px solid hsl(var(--border));
  }
}
</style>
