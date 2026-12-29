import { mount } from '@vue/test-utils';

import { describe, expect, it } from 'vitest';

import DataTableFilterField from './DataTableFilterField.vue';

describe('dataTableFilterField', () => {
  it('uses the shadcn-vue Form composition with a container-responsive label', () => {
    const wrapper = mount(DataTableFilterField, {
      props: { label: '用户名' },
      slots: {
        default: '<input aria-label="用户名" />',
      },
    });

    expect(wrapper.find('[data-slot="form-item"]').classes()).toContain(
      'grid-cols-[auto_minmax(0,1fr)]',
    );
    expect(wrapper.find('[data-slot="form-item"]').classes()).toContain(
      'items-center',
    );
    // 标签恒不换行：折到控件上方会让筛选区高度翻倍
    expect(wrapper.find('[data-slot="form-label"]').classes()).toContain(
      'whitespace-nowrap',
    );
    expect(wrapper.find('[data-slot="form-label"]').text()).toBe('用户名');
    expect(wrapper.find('[data-slot="form-control"]').attributes('id')).toBe(
      wrapper.find('input').attributes('id'),
    );
    expect(wrapper.find('input').attributes('aria-describedby')).toContain(
      'form-item-description',
    );
    expect(wrapper.html()).not.toContain('border-r');
  });

  it('keeps caller layout classes additive', () => {
    const wrapper = mount(DataTableFilterField, {
      props: {
        class: 'wide-field',
        label: '关键字',
      },
    });

    expect(wrapper.find('[data-slot="form-item"]').classes()).toContain(
      'wide-field',
    );
  });
});
