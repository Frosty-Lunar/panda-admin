/**
 * 类名合并统一走 shadcn 官方的 `cn` 包（clsx + tailwind-merge 的编译版替代品）。
 * 相比运行期解析 tailwind-merge 的规则表，体积约为 1/2，输出保持一致，
 * 也正好是 shadcn-vue registry 生成组件的默认依赖。
 */
export { cn } from 'cn';
