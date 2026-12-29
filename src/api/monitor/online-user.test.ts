import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  forceLogoutAllOnlineUserSessions,
  forceLogoutOnlineUser,
  getOnlineUserStats,
  pageOnlineUsers,
} from './online-user';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));

vi.mock('#/api/request', () => ({ requestClient: { get, post } }));

describe('system online-session API', () => {
  beforeEach(() => vi.clearAllMocks());

  it('pages sessions using account and IP filters, relative to the system base', () => {
    const params = {
      pageNo: 1,
      pageSize: 10,
      username: 'admin',
      loginIp: '127.0.0.1',
    };
    void pageOnlineUsers(params);
    expect(get).toHaveBeenCalledWith('/monitor/online-session/page', {
      params,
    });
  });

  it('loads the exact session statistics', () => {
    void getOnlineUserStats();
    expect(get).toHaveBeenCalledWith('/monitor/online-session/statistics');
  });

  it('revokes one stable session ID in the JSON body', () => {
    void forceLogoutOnlineUser('session-one');
    expect(post).toHaveBeenCalledWith('/monitor/online-session/revoke', {
      sessionId: 'session-one',
    });
  });

  it('revokes every session of one account in the JSON body', () => {
    void forceLogoutAllOnlineUserSessions(42);
    expect(post).toHaveBeenCalledWith('/monitor/online-session/revoke-all', {
      userId: 42,
    });
  });
});
