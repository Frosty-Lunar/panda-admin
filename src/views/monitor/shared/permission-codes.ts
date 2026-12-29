export const MONITOR_PERMISSION_CODES = {
  apiLog: {
    page: 'monitor:apiLog:page',
    detail: 'monitor:apiLog:detail',
    delete: 'monitor:apiLog:delete',
    deleteBatch: 'monitor:apiLog:deleteBatch',
    clear: 'monitor:apiLog:clear',
    export: 'monitor:apiLog:export',
    cleanExpired: 'monitor:apiLog:cleanExpired',
    stats: 'monitor:apiLog:stats',
  },
  loginLog: {
    page: 'monitor:loginLog:page',
    get: 'monitor:loginLog:get',
    delete: 'monitor:loginLog:deleteLoginLog',
    batchDelete: 'monitor:loginLog:batchDeleteLoginLogs',
    export: 'monitor:loginLog:export',
  },
  onlineUser: {
    page: 'monitor:onlineUser:page',
    forceLogout: 'monitor:onlineUser:forceLogout',
  },
  system: {
    query: 'monitor:system:query',
  },
  cache: {
    overview: 'monitor:cache:overview',
    stats: 'monitor:cache:stats',
    config: 'monitor:cache:config',
    health: 'monitor:cache:health',
    clear: 'monitor:cache:clear',
    clearAll: 'monitor:cache:clear-all',
  },
  druid: {
    query: 'monitor:druid:query',
  },
} as const;
