/**
 * 浏览器替身：`@napi-rs/canvas` 是 Node 原生模块（随包携带 .node 二进制），
 * 仅供 emf-converter 在没有 DOM 的 Node 环境中绘制 EMF/WMF。
 *
 * 浏览器侧该分支不可达（emf-converter 检测到 OffscreenCanvas 后直接返回 null，
 * 不会执行动态 import），但打包器仍会静态解析依赖并尝试装载原生二进制而报错，
 * 因此通过 vite alias 指向本文件。若真被调用说明环境假设失效，直接抛错暴露。
 */
export const Canvas: unknown = undefined;

const UNAVAILABLE = '@napi-rs/canvas is not available in the browser';

export function createCanvas(): never {
  throw new Error(UNAVAILABLE);
}

export async function loadImage(): Promise<never> {
  throw new Error(UNAVAILABLE);
}

export default { Canvas, createCanvas, loadImage };
