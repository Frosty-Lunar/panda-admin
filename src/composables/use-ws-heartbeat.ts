export interface WsHeartbeatOptions {
  /** 发送 ping 的间隔(毫秒) */
  intervalMs?: number;
  /** 发出 ping 后等待服务端任意消息的超时(毫秒),超时判定连接假死 */
  timeoutMs?: number;
  /** 连接处于 OPEN 状态时发送一帧 "ping" */
  sendPing: () => void;
  /** 心跳超时回调:调用方应关闭连接并走重连/降级流程 */
  onStale: () => void;
}

export interface WsHeartbeat {
  /** 开始心跳循环(重复调用会先停止上一轮) */
  start: () => void;
  /** 停止心跳并清空状态 */
  stop: () => void;
  /** 收到服务端任意一帧时调用,证明连接存活 */
  markAlive: () => void;
}

const DEFAULT_PING_INTERVAL_MS = 30_000;
const DEFAULT_PONG_TIMEOUT_MS = 10_000;

/**
 * WebSocket 应用层心跳:定时发送 ping,若在超时前未收到服务端任意一帧
 * (pong 或推送),判定连接假死并回调 onStale,由调用方关闭重连。
 * 半开 TCP(休眠唤醒、NAT 超时)不会触发 close 事件,只有靠心跳发现。
 */
export function createWsHeartbeat(options: WsHeartbeatOptions): WsHeartbeat {
  const intervalMs = options.intervalMs ?? DEFAULT_PING_INTERVAL_MS;
  const timeoutMs = options.timeoutMs ?? DEFAULT_PONG_TIMEOUT_MS;
  let pingTimer: null | ReturnType<typeof setInterval> = null;
  let staleTimer: null | ReturnType<typeof setTimeout> = null;
  let awaitingPong = false;

  function clearStaleTimer() {
    if (staleTimer) {
      clearTimeout(staleTimer);
      staleTimer = null;
    }
  }

  function sendPing() {
    if (awaitingPong) return; // 上一帧尚未确认,等待超时判定
    awaitingPong = true;
    options.sendPing();
    staleTimer = setTimeout(() => {
      awaitingPong = false;
      options.onStale();
    }, timeoutMs);
  }

  function startHeartbeat() {
    stopHeartbeat();
    pingTimer = setInterval(sendPing, intervalMs);
  }

  function stopHeartbeat() {
    if (pingTimer) {
      clearInterval(pingTimer);
      pingTimer = null;
    }
    clearStaleTimer();
    awaitingPong = false;
  }

  function markAliveInternal() {
    awaitingPong = false;
    clearStaleTimer();
  }

  return {
    /** 开始心跳循环(重复调用会先停止上一轮) */
    start: startHeartbeat,
    /** 停止心跳并清空状态 */
    stop: stopHeartbeat,
    /** 收到服务端任意一帧时调用,证明连接存活 */
    markAlive: markAliveInternal,
  };
}
