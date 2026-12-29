/**
 * 样式入口的模块声明。
 *
 * `@panda/styles/*` 与 `@panda/skins/styles/*` 在 vite/tsconfig 里指向真实
 * 的 css/scss 文件，TypeScript 没有对应实现文件，这里补齐副作用导入的类型。
 */
declare module '@panda/styles/global';
declare module '@panda/skins/styles/soft.css';
