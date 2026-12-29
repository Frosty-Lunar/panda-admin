import type { SkinRecipe } from '../recipe/types';

const medicalCleanRecipe: SkinRecipe = {
  id: 'medical-clean',
  label: 'Medical Clean',
  prompt: '医疗管理系统，清爽青绿，专业可信',
  archetype: 'medical',
  source: 'ai',
  description: '医疗健康：青绿可信 + soft-depth 组件/壳层',
  mode: 'light',
  secondary: '#5EEAD4',
  seed: {
    colorPrimary: '#0D9488',
    colorInfo: '#5EEAD4',
    colorBgBase: '#F0FDFA',
    colorBgContainer: '#FFFFFF',
    colorBorder: '#0D9488',
    colorTextBase: '#134E4A',
    colorError: '#E85D5D',
    colorSuccess: '#2BB673',
    colorWarning: '#E6A23C',
    borderRadius: 10,
    lineWidth: 1,
    controlHeight: 34,
    fontSize: 14,
  },
};

export { medicalCleanRecipe };
