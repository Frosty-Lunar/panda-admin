/**
 * shadcn-vue CLI 约定入口：生成的组件统一从 `#/lib/shadcn-ui/src/lib/utils` 引入 `cn`。
 * 实际实现仍复用 shared 包的 cn，避免重复依赖 clsx / tailwind-merge。
 */
export { cn } from '#/lib/shared/src/utils';
