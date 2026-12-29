import { describe, expect, it, vi } from 'vitest';

import { uploadFileApi } from './file';

const { post } = vi.hoisted(() => ({ post: vi.fn() }));

vi.mock('#/api/request', () => ({
  requestClient: { post },
}));

describe('uploadFileApi', () => {
  it('posts multipart data without a storage id to the global upload endpoint', async () => {
    const file = new File(['content'], 'avatar.png', { type: 'image/png' });

    await uploadFileApi(file, 'avatar');

    expect(post).toHaveBeenCalledWith('/file/upload', expect.any(FormData), {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    const formData = post.mock.calls[0]?.[1] as FormData;
    expect(formData.get('file')).toBe(file);
    expect(formData.get('directory')).toBe('avatar');
    expect([...formData.keys()]).toEqual(['file', 'directory']);
  });
});
