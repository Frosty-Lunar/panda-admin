import type { SkinRecipe } from '../recipe/types';

const financeTrustRecipe: SkinRecipe = {
  id: 'finance-trust',
  label: 'Finance Trust',
  prompt: '金融后台，深蓝稳重，紧凑正式',
  archetype: 'finance',
  source: 'ai',
  description: '金融政务：深蓝主色 + 全组件 token（紧凑密度）',
  mode: 'light',
  secondary: '#3B82F6',
  seed: {
    colorPrimary: '#1B4F72',
    colorInfo: '#3B82F6',
    colorBgBase: '#F0F3F8',
    colorBgContainer: '#FFFFFF',
    colorBorder: '#94A3B8',
    colorTextBase: '#0B1F33',
    colorError: '#CF1322',
    colorSuccess: '#389E0D',
    colorWarning: '#D48806',
    borderRadius: 6,
    lineWidth: 1,
    controlHeight: 30,
    fontSize: 13,
  },
};

export { financeTrustRecipe };
