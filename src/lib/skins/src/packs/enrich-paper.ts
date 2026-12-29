import type { SkinPack } from '../types';

/**
 * paper 皮肤的富化：在配方编译产物之上叠加「纸上生花」的品牌细节。
 * - 全局字体：正文 sans（中文优先），品牌面（Logo / 菜单 / 卡片标题）用衬线；
 * - 侧栏纸纹：极淡的红点纹理呼应宣纸；
 * - 选中态：朱砂底 + 纸色文字，像一方盖在纸上的印。
 */
function enrichPaperPack(base: SkinPack): SkinPack {
  const serif =
    '"Noto Serif SC","Source Han Serif SC","Songti SC","STSong","SimSun",serif';
  const chrome = `
/* Auto chrome for data-skin="paper" — 纸上生花品牌层 */
html[data-skin='paper'] {
  --paper-font-serif: ${serif};
}

/* 品牌面使用衬线：Logo 文字、侧栏菜单、页签、卡片/页标题 */
html[data-skin='paper'] a span.font-semibold,
html[data-skin='paper'] .panda-menu,
html[data-skin='paper'] nav span,
html[data-skin='paper'] h1,
html[data-skin='paper'] h2,
html[data-skin='paper'] h3,
html[data-skin='paper'] .ant-card-head-title,
html[data-skin='paper'] .ant-modal-title,
html[data-skin='paper'] .text-lg.font-semibold {
  font-family: var(--paper-font-serif);
}

/* 侧栏宣纸点纹（仅亮色） */
html[data-skin='paper']:not(.dark) .panda-layout-side,
html[data-skin='paper']:not(.dark) aside {
  background-image:
    radial-gradient(rgba(167, 43, 34, 0.045) 1px, transparent 1px);
  background-size: 12px 12px;
}

/* Logo 图标轻投影，如纸片浮起 */
html[data-skin='paper'] img[alt] {
  filter: drop-shadow(0 2px 6px rgba(124, 29, 22, 0.35));
}
`.trim();

  return {
    ...base,
    antd: {
      ...base.antd,
      token: {
        ...base.antd?.token,
        fontFamily:
          '"PingFang SC","Microsoft YaHei","Segoe UI",-apple-system,BlinkMacSystemFont,sans-serif',
      },
    },
    chromeCss: `${base.chromeCss ?? ''}\n${chrome}`,
  };
}

export { enrichPaperPack };
