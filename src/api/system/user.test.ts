import { describe, expect, it, vi } from 'vitest';

import {
  deleteUsers,
  exportUsers,
  getUserImportTemplate,
  importUsers,
} from './user';

const { del, get, post } = vi.hoisted(() => ({
  del: vi.fn(),
  get: vi.fn(),
  post: vi.fn(),
}));

vi.mock('#/api/request', () => ({
  requestClient: { delete: del, get, post },
}));

describe('system user file and batch APIs', () => {
  it('sends batch deletion IDs in the request body', () => {
    void deleteUsers([1, 2]);

    expect(del).toHaveBeenCalledWith('/users/batch', {
      data: { ids: [1, 2] },
    });
  });

  it('posts exported-user filters as JSON and requests a response body blob', () => {
    const data = { roleId: 3, status: 0, username: 'alice' };

    void exportUsers(data);

    expect(post).toHaveBeenCalledWith('/users/export', data, {
      responseReturn: 'body',
      responseType: 'blob',
    });
  });

  it('downloads the import template as a response body blob', () => {
    void getUserImportTemplate();

    expect(get).toHaveBeenCalledWith('/users/import-template', {
      responseReturn: 'body',
      responseType: 'blob',
    });
  });

  it('uploads the selected file and explicit update support as multipart form data', () => {
    const file = new File(['user rows'], 'users.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    void importUsers(file, true);

    expect(post).toHaveBeenCalledTimes(1);
    const call = post.mock.calls[0];
    expect(call).toBeDefined();
    const [url, formData, config] = call ?? [];
    expect(url).toBe('/users/import');
    expect(formData).toBeInstanceOf(FormData);
    expect(formData.get('file')).toBe(file);
    expect(formData.get('updateSupport')).toBe('true');
    expect(config).toEqual({
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  });
});
