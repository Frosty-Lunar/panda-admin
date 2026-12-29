type LayoutType =
  | 'full-content'
  | 'header-mixed-nav'
  | 'header-nav'
  | 'header-sidebar-nav'
  | 'mixed-nav'
  | 'sidebar-mixed-nav'
  | 'sidebar-nav';

type ThemeModeType = 'auto' | 'dark' | 'light';

/**
 * 偏好设置按钮位置
 * auto 自动（按布局上下文在 header/fixed 间切换）
 * fixed 固定在屏幕右边缘
 * header 顶栏
 * user-dropdown 用户的下拉弹出框中
 * none 不显示
 */
type PreferencesButtonPositionType =
  | 'auto'
  | 'fixed'
  | 'header'
  | 'none'
  | 'user-dropdown';

type BuiltinThemeType =
  | 'classic-blue'
  | 'custom'
  | 'deep-blue'
  | 'deep-green'
  | 'default'
  | 'gray'
  | 'green'
  | 'neutral'
  | 'orange'
  | 'pink'
  | 'red'
  | 'rose'
  | 'sky-blue'
  | 'slate'
  | 'stone'
  | 'violet'
  | 'yellow'
  | 'zinc'
  | (string & {});

type ContentCompactType = 'compact' | 'wide';

type LayoutHeaderModeType = 'auto' | 'auto-scroll' | 'fixed' | 'static';
type LayoutHeaderMenuAlignType = 'center' | 'end' | 'start';

/**
 * 登录过期模式
 * modal 弹窗模式
 * page 页面模式
 */
type LoginExpiredModeType = 'modal' | 'page';

/**
 * 面包屑样式
 * background 背景
 * normal 默认
 */
type BreadcrumbStyleType = 'background' | 'normal';

/**
 * 权限模式
 * backend 后端权限模式
 * frontend 前端权限模式
 * mixed 混合权限模式
 */
type AccessModeType = 'backend' | 'frontend' | 'mixed';

/**
 * 导航风格
 * plain 朴素
 * rounded 圆润
 */
type NavigationStyleType = 'plain' | 'rounded';

/**
 * 标签栏风格
 * brisk 轻快（指示线）
 * button 按钮
 * capsule 胶囊
 * card 卡片
 * chrome 谷歌
 * indicator 指示线
 * plain 朴素
 * segment 分段（浅灰凹槽内的圆角小块，参考站风格）
 */
type TabsStyleType =
  | 'brisk'
  | 'button'
  | 'capsule'
  | 'card'
  | 'chrome'
  | 'indicator'
  | 'plain'
  | 'segment';

/**
 * 导航样式
 * classic 经典（侧栏与内容区贴边相接）
 * embedded 嵌入式（内容区是一张圆角卡片，嵌在侧栏底色上）
 * floating 浮动式（侧栏是悬浮的圆角卡片，与边缘留出间距）
 */
type NavStyleType = 'classic' | 'embedded' | 'floating';

/**
 * 界面密度
 * ultra-compact 极紧凑
 * compact 紧凑
 * standard 标准
 * comfortable 舒展
 * loose 宽松
 */
type DensityType =
  | 'comfortable'
  | 'compact'
  | 'loose'
  | 'standard'
  | 'ultra-compact';

/**
 * 页面水印模式
 * dark 暗水印（肉眼几乎不可见，不影响阅读）
 * light 明水印（浅色斜排文字平铺在页面上）
 */
type WatermarkModeType = 'dark' | 'light';

/**
 * 页面切换动画
 */
type PageTransitionType = 'fade' | 'fade-down' | 'fade-slide' | 'fade-up';

/**
 * 页面切换动画
 * panel-center 居中布局
 * panel-left 居左布局
 * panel-right 居右布局
 */
type AuthPageLayoutType = 'panel-center' | 'panel-left' | 'panel-right';

/**
 * 时区选项
 */
interface TimezoneOption {
  label: string;
  offset: number;
  timezone: string;
}

export type {
  AccessModeType,
  AuthPageLayoutType,
  BreadcrumbStyleType,
  BuiltinThemeType,
  ContentCompactType,
  DensityType,
  LayoutHeaderMenuAlignType,
  LayoutHeaderModeType,
  LayoutType,
  LoginExpiredModeType,
  NavigationStyleType,
  NavStyleType,
  PageTransitionType,
  PreferencesButtonPositionType,
  TabsStyleType,
  ThemeModeType,
  TimezoneOption,
  WatermarkModeType,
};
