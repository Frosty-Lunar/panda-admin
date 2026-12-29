import { mount } from '@vue/test-utils';

import { describe, expect, it, vi } from 'vitest';

import PandaSelect from './select.vue';

function mountSelect(clearValue?: number | string) {
  return mount(PandaSelect, {
    attachTo: document.body,
    props: {
      allowClear: true,
      clearValue,
      modelValue: 0,
      options: [
        { label: '开启', value: 0 },
        { label: '关闭', value: 1 },
      ],
    },
    global: {
      stubs: {
        Select: {
          template: '<div><slot /></div>',
        },
        SelectContent: true,
        SelectItem: true,
        SelectTrigger: {
          template: '<div><slot /></div>',
        },
        SelectValue: true,
      },
    },
  });
}

describe('pandaSelect', () => {
  it('clears the model without opening the trigger', async () => {
    const wrapper = mountSelect();
    const triggerPointerDown = vi.fn();
    wrapper.element.addEventListener('pointerdown', triggerPointerDown);

    const clearButton = wrapper.get('[data-clear-button]');
    await clearButton.trigger('pointerdown');
    await clearButton.trigger('click');

    expect(triggerPointerDown).not.toHaveBeenCalled();
    expect(wrapper.emitted('update:modelValue')).toEqual([[undefined]]);
    wrapper.unmount();
  });

  it('can write an empty string when clearing a filter', async () => {
    const wrapper = mountSelect('');

    const clearButton = wrapper.get('[data-clear-button]');
    await clearButton.trigger('pointerdown');
    await clearButton.trigger('click');

    expect(wrapper.emitted('update:modelValue')).toEqual([['']]);
    wrapper.unmount();
  });
});
