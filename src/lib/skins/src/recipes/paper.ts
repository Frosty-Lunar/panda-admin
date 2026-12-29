import type { SkinRecipe } from '../recipe/types';

/**
 * 纸上生花：剪纸文化科普系统的后台皮肤。
 * 与用户端（apps/user）共享同一套视觉令牌——
 * 宣纸米白 / 朱砂红 / 墨棕 / 铜金点缀，衬线品牌字。
 */
const paperRecipe: SkinRecipe = {
  id: 'paper',
  label: '纸上生花 · 剪纸',
  prompt: '剪纸文化科普后台，宣纸米白底、朱砂红主色、铜金点缀、温暖纸感',
  archetype: 'education',
  source: 'recipe',
  description: '纸上生花：朱砂红 + 宣纸底，与用户端 apps/user 一脉相承',
  mode: 'light',
  secondary: '#B8863B',
  seed: {
    colorPrimary: '#A72B22',
    colorInfo: '#B8863B',
    colorBgBase: '#F6EFE3',
    colorBgContainer: '#FFFDF8',
    colorBorder: '#D8C6A4',
    colorTextBase: '#31241D',
    colorError: '#C0392B',
    colorSuccess: '#3F6E5A',
    colorWarning: '#C77F2B',
    borderRadius: 10,
    lineWidth: 1,
    controlHeight: 34,
    fontSize: 14,
  },
  layout: {
    contentCompact: 'wide',
    layout: 'sidebar-nav',
    tabbarStyle: 'brisk',
  },
};

export { paperRecipe };
