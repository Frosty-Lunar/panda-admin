import type { VueWrapper } from '@vue/test-utils';

import { mount } from '@vue/test-utils';

import { afterEach, describe, expect, it, vi } from 'vitest';

import SliderCaptcha from './index.vue';

const wrappers: VueWrapper[] = [];

function createPointerEvent(type: string, pageX: number) {
  const event = new PointerEvent(type, {
    bubbles: true,
    button: 0,
    cancelable: true,
    pointerId: 1,
  });
  Object.defineProperty(event, 'pageX', { value: pageX });
  return event;
}

function mountCaptcha() {
  const wrapper = mount(SliderCaptcha);
  wrappers.push(wrapper);

  const action = wrapper.get('[name="captcha-action"]');
  const root = wrapper.element as HTMLElement;
  const actionElement = action.element as HTMLElement;
  const wrapperWidth = vi.fn(() => 220);
  const actionWidth = vi.fn(() => 40);
  Object.defineProperty(root, 'offsetWidth', {
    configurable: true,
    get: wrapperWidth,
  });
  Object.defineProperty(actionElement, 'offsetWidth', {
    configurable: true,
    get: actionWidth,
  });
  Object.defineProperty(actionElement, 'setPointerCapture', {
    configurable: true,
    value: vi.fn(),
  });

  return {
    actionElement,
    actionWidth,
    root,
    wrapper,
    wrapperWidth,
  };
}

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) {
    wrapper.unmount();
  }
  vi.unstubAllGlobals();
});

describe('sliderCaptcha', () => {
  it('coalesces pointer moves and caches drag dimensions', async () => {
    let pendingFrame: FrameRequestCallback | undefined;
    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn((callback: FrameRequestCallback) => {
        pendingFrame = callback;
        return 1;
      }),
    );
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    const { actionElement, actionWidth, root, wrapper, wrapperWidth } =
      mountCaptcha();

    actionElement.dispatchEvent(createPointerEvent('pointerdown', 10));
    expect(wrapperWidth).toHaveBeenCalledOnce();
    expect(actionWidth).toHaveBeenCalledOnce();

    wrapperWidth.mockClear();
    actionWidth.mockClear();
    root.dispatchEvent(createPointerEvent('pointermove', 40));
    root.dispatchEvent(createPointerEvent('pointermove', 70));
    root.dispatchEvent(createPointerEvent('pointermove', 100));

    expect(wrapperWidth).not.toHaveBeenCalled();
    expect(actionWidth).not.toHaveBeenCalled();
    expect(wrapper.emitted('move')).toBeUndefined();

    pendingFrame?.(0);

    expect(wrapper.emitted('move')).toEqual([
      [expect.objectContaining({ moveX: 90 })],
    ]);
  });
});
