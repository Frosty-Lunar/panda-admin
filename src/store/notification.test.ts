import type { NotificationApi } from '#/api/notification';

import { useAccessStore } from '@panda/stores';

import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useNotificationStore } from './notification';

vi.mock('@panda/hooks', () => ({
  useAppConfig: () => ({
    apiURL: 'https://notification-api.example.test/api',
  }),
}));

vi.mock('#/api/notification', () => ({
  clearAllNotifications: vi.fn(),
  getMyNotifications: vi.fn(),
  getMyStats: vi.fn(),
  markAllAsRead: vi.fn(),
  markAsRead: vi.fn(),
  removeNotification: vi.fn(),
}));

type WebSocketEventType = 'close' | 'error' | 'message' | 'open';
type WebSocketListener = (event: Event | MessageEvent<string>) => void;

const webSocketEventTypes: Record<WebSocketEventType, true> = {
  close: true,
  error: true,
  message: true,
  open: true,
};

class FakeWebSocket {
  static instances: FakeWebSocket[] = [];

  readonly sentMessages: string[] = [];
  readonly url: string;

  private readonly listeners: Record<
    WebSocketEventType,
    Set<WebSocketListener>
  > = {
    close: new Set(),
    error: new Set(),
    message: new Set(),
    open: new Set(),
  };

  constructor(url: string) {
    this.url = url;
    FakeWebSocket.instances.push(this);
  }

  addEventListener(
    eventType: string,
    listener: EventListenerOrEventListenerObject,
  ): void {
    if (!isWebSocketEventType(eventType) || typeof listener !== 'function') {
      return;
    }
    this.listeners[eventType].add(listener);
  }

  close(): void {
    this.emit('close', new Event('close'));
  }

  emitMessage(data: string): void {
    this.emit('message', new MessageEvent('message', { data }));
  }

  emitOpen(): void {
    this.emit('open', new Event('open'));
  }

  send(payload: string): void {
    this.sentMessages.push(payload);
  }

  private emit(
    eventType: WebSocketEventType,
    event: Event | MessageEvent<string>,
  ): void {
    this.listeners[eventType].forEach((listener) => listener(event));
  }
}

function isWebSocketEventType(value: string): value is WebSocketEventType {
  return value in webSocketEventTypes;
}

function latestSocket(): FakeWebSocket {
  const socket = FakeWebSocket.instances.at(-1);
  if (!socket) {
    throw new Error('Expected the notification store to create a WebSocket');
  }
  return socket;
}

function setLocation(url: string): void {
  Object.defineProperty(globalThis, 'location', {
    configurable: true,
    value: new URL(url),
  });
}

const initialLocation = globalThis.location;

const unreadNotification: NotificationApi.NotificationItemVO = {
  id: 1,
  title: '需要处理的通知',
  message: '通知内容',
  priority: 'IMPORTANT',
  isRead: false,
  date: '2026-07-10T10:00:00',
};

describe('useNotificationStore WebSocket contract', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    FakeWebSocket.instances = [];
    vi.stubGlobal('WebSocket', FakeWebSocket);
  });

  afterEach(() => {
    useNotificationStore().disconnectWs();
    vi.unstubAllGlobals();
    setLocation(initialLocation.href);
  });

  it('does not open a WebSocket when the access token is empty', () => {
    const store = useNotificationStore();

    store.connectWs();

    expect(FakeWebSocket.instances).toEqual([]);
    expect(store.wsConnected).toBe(false);
  });

  it.each([
    ['http://admin.example.test', 'ws:'],
    ['https://admin.example.test', 'wss:'],
  ])(
    'uses %s to select %s without placing the token in the URL',
    (pageUrl, protocol) => {
      setLocation(pageUrl);
      const accessStore = useAccessStore();
      accessStore.setAccessToken('token /?&= value');

      useNotificationStore().connectWs();

      const socket = latestSocket();
      expect(socket.url).toBe(
        `${protocol}//notification-api.example.test/ws/notification`,
      );
      socket.emitOpen();
      expect(socket.sentMessages).toEqual([
        JSON.stringify({ type: 'AUTH', token: 'token /?&= value' }),
      ]);
    },
  );

  it('applies top-level notification messages and ignores malformed payloads', () => {
    useAccessStore().setAccessToken('valid-token');
    const store = useNotificationStore();
    store.connectWs();

    const socket = latestSocket();
    socket.emitOpen();
    expect(store.wsConnected).toBe(false);
    socket.emitMessage(JSON.stringify({ type: 'AUTHENTICATED' }));
    socket.emitMessage(
      JSON.stringify({
        type: 'NEW_NOTIFICATION',
        notification: unreadNotification,
      }),
    );

    expect(store.wsConnected).toBe(true);
    expect(store.items).toEqual([unreadNotification]);
    expect(store.unreadCount).toBe(1);

    socket.emitMessage(JSON.stringify({ type: 'UNREAD_COUNT', count: 7 }));
    socket.emitMessage('{not-json');

    expect(store.unreadCount).toBe(7);
    expect(store.items).toEqual([unreadNotification]);
  });
});
