import type { SkinRecipe } from '../recipe/types';

const eduWarmRecipe: SkinRecipe = {
  id: 'edu-warm',
  label: 'Education Warm',
  prompt: '教育培训后台，靛蓝温暖',
  archetype: 'education',
  source: 'ai',
  description: '教育培训：靛蓝 + soft-depth 壳层/组件',
  mode: 'light',
  secondary: '#F0A202',
  seed: {
    colorPrimary: '#4F46E5',
    colorInfo: '#818CF8',
    colorBgBase: '#F5F3FF',
    colorBgContainer: '#FFFFFF',
    colorBorder: '#4F46E5',
    colorTextBase: '#2A2440',
    colorError: '#E35D6A',
    colorSuccess: '#49B675',
    colorWarning: '#F0A202',
    borderRadius: 12,
    lineWidth: 1,
    controlHeight: 34,
    fontSize: 14,
  },
};

export { eduWarmRecipe };
