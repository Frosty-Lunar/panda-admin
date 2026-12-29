import { mount } from '@vue/test-utils';

import { describe, expect, it } from 'vitest';

import DataTableFilter from './DataTableFilter.vue';

const slots = {
  default: '<div data-test="basic-field">基础字段</div>',
  advanced: '<div data-test="advanced-field">高级构建器</div>',
  actions: '<button data-test="actions">搜索</button>',
};

describe('dataTableFilter', () => {
  it('lays out basic fields in up to four responsive columns', () => {
    const wrapper = mount(DataTableFilter, {
      props: { viewMode: 'basic' },
      slots,
    });

    expect(wrapper.find('[data-test="basic-field"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="advanced-field"]').exists()).toBe(false);
    expect(wrapper.find('[data-filter-content]').classes()).toContain('grid');
    expect(wrapper.find('[data-filter-content]').classes()).toContain(
      '@2xl/data-filter:grid-cols-2',
    );
    expect(wrapper.find('[data-filter-content]').classes()).toContain(
      '@4xl/data-filter:grid-cols-3',
    );
    expect(wrapper.find('[data-filter-content]').classes()).toContain(
      '@6xl/data-filter:grid-cols-4',
    );
    expect(wrapper.find('[data-filter-actions]').classes()).toContain(
      'justify-end',
    );
    // 宽屏按钮与字段同排，占右侧四分之一
    expect(wrapper.find('[data-filter-actions]').classes()).toContain(
      '@5xl/data-filter:w-1/4',
    );
  });

  it('switches to the advanced builder while keeping the actions available', () => {
    const wrapper = mount(DataTableFilter, {
      props: { viewMode: 'advanced' },
      slots,
    });

    expect(wrapper.find('[data-test="basic-field"]').exists()).toBe(false);
    expect(wrapper.find('[data-test="advanced-field"]').exists()).toBe(true);
    expect(
      wrapper.find('[data-filter-actions]').attributes('data-filter-actions'),
    ).toBe('');
    expect(wrapper.find('[data-test="actions"]').exists()).toBe(true);
  });

  it('keeps the header visible above the fields', () => {
    const wrapper = mount(DataTableFilter, {
      props: { viewMode: 'basic' },
      slots: {
        ...slots,
        header: '<h2 data-test="header">查询条件</h2>',
      },
    });

    expect(wrapper.find('[data-test="header"]').exists()).toBe(true);
  });

  it('can collapse the filter fields while keeping a labelled trigger', async () => {
    const wrapper = mount(DataTableFilter, {
      props: {
        collapsible: true,
        defaultOpen: true,
        title: '查询条件',
        viewMode: 'basic',
      },
      slots,
    });

    expect(wrapper.text()).toContain('查询条件');
    expect(wrapper.find('[data-test="basic-field"]').exists()).toBe(true);
    expect(wrapper.find('[aria-label="收起查询条件"]').exists()).toBe(true);

    await wrapper.find('[aria-label="收起查询条件"]').trigger('click');

    expect(wrapper.find('[aria-label="展开查询条件"]').exists()).toBe(true);
  });
});
