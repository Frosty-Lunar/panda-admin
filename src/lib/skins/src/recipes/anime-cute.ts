import type { SkinRecipe } from '../recipe/types';

/** Ant Design AI demo: 动漫主题，偏可爱，大量的粉色和蓝色 — soft-depth surfaces */
const animeCuteRecipe: SkinRecipe = {
  id: 'anime-cute',
  label: 'Anime Cute',
  prompt: '动漫主题，偏可爱，大量的粉色和蓝色',
  archetype: 'anime',
  source: 'ai',
  description: '对标 Ant Design AI：粉蓝二次元，全组件 token + 壳层 chrome',
  mode: 'light',
  secondary: '#5B8FF9',
  seed: {
    colorPrimary: '#FF6B9D',
    colorInfo: '#5B8FF9',
    colorBgBase: '#FFF0F6',
    colorBgContainer: '#FFFFFF',
    colorBorder: '#FF6B9D',
    colorTextBase: '#3D2C3E',
    colorError: '#F071A5',
    colorSuccess: '#5EC4A0',
    colorWarning: '#FFB347',
    borderRadius: 16,
    lineWidth: 2,
    controlHeight: 36,
    fontSize: 14,
  },
};

export { animeCuteRecipe };
