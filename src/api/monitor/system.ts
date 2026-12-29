import { requestClient } from '#/api/request';

export namespace SystemMonitorApi {
  export interface SectionState {
    errorMessage?: string;
  }

  export interface Overview extends SectionState {
    hostname?: string;
    osName?: string;
    osVersion?: string;
    osArch?: string;
    cpuModel?: string;
    cpuCores?: number;
    cpuUsage?: number;
    totalMemoryBytes?: number;
    usedMemoryBytes?: number;
    memoryUsage?: number;
    jvmName?: string;
    jvmVersion?: string;
    jvmUptimeMillis?: number;
    jvmMemoryUsedBytes?: number;
    jvmMemoryMaxBytes?: number;
  }

  export interface Runtime extends SectionState {
    manufacturer?: string;
    family?: string;
    version?: string;
    buildNumber?: string;
    bitness?: number;
    processCount?: number;
    threadCount?: number;
    bootTime?: string;
    uptimeMillis?: number;
    jvmName?: string;
    jvmVendor?: string;
    jvmVersion?: string;
    jvmStartTime?: string;
    jvmUptimeMillis?: number;
    memory?: {
      heapCommitted?: number;
      heapMax?: number;
      heapUsed?: number;
      nonHeapMax?: number;
      nonHeapUsed?: number;
    };
    properties?: Record<string, string>;
  }

  export interface Server extends SectionState {
    cpu?: {
      family?: string;
      logicalProcessors?: number;
      maxFreq?: number;
      model?: string;
      name?: string;
      physicalProcessors?: number;
      vendor?: string;
    };
    memory?: {
      available?: number;
      swapTotal?: number;
      swapUsed?: number;
      total?: number;
    };
    motherboard?: {
      manufacturer?: string;
      model?: string;
      serialNumber?: string;
    };
  }

  export interface Performance extends SectionState {
    cpuUsage?: number;
    memoryUsage?: number;
    diskUsage?: number;
    loadAverage1m?: number;
    loadAverage5m?: number;
    loadAverage15m?: number;
    timestamp?: number;
  }

  export interface ApplicationMetrics extends SectionState {
    processUptimeMillis?: number;
    processCpuUsage?: number;
    systemCpuUsage?: number;
    jvmHeapUsage?: number;
    jvmHeapUsedBytes?: number;
    jvmHeapMaxBytes?: number;
    jvmNonHeapUsedBytes?: number;
    jvmNonHeapMaxBytes?: number;
    jvmThreadLiveCount?: number;
    jvmThreadDaemonCount?: number;
    httpRequestCount?: number;
    httpErrorCount?: number;
    httpAvgDurationMillis?: number;
    httpMaxDurationMillis?: number;
  }

  export interface Storage extends SectionState {
    disks?: Array<{
      model?: string;
      name?: string;
      readBytes?: number;
      reads?: number;
      serial?: string;
      size?: number;
      writeBytes?: number;
      writes?: number;
    }>;
    fileSystems?: Array<{
      freeSpace?: number;
      mount?: string;
      name?: string;
      totalSpace?: number;
      type?: string;
      usableSpace?: number;
      usage?: number;
    }>;
    totalBytes?: number;
    usedBytes?: number;
    freeBytes?: number;
    usage?: number;
  }

  export interface Network extends SectionState {
    interfaces?: Array<{
      bytesRecv?: number;
      bytesSent?: number;
      displayName?: string;
      inErrors?: number;
      ipv4?: string[];
      ipv6?: string[];
      macAddr?: string;
      mtu?: number;
      name?: string;
      outErrors?: number;
      packetsRecv?: number;
      packetsSent?: number;
      speed?: number;
    }>;
  }

  export interface Summary {
    lastUpdatedAt?: string;
    overview?: Overview;
    runtime?: Runtime;
    server?: Server;
    performance?: Performance;
    application?: ApplicationMetrics;
    storage?: Storage;
    network?: Network;
  }
}

export namespace SystemProcessApi {
  export interface Process {
    pid: number;
    name: string;
    user: string;
    state: string;
    cpuUsage: number;
    memoryUsage: number;
    residentSetSize: number;
    virtualSize: number;
    threadCount: number;
    startTime: number;
  }
}

/**
 * 系统监控摘要：宿主清点（OSHI）与运行指标（Micrometer/Actuator 同源）已由
 * 后端在服务端聚合为单一接口，前端只消费一次请求，不再直连管理端口拼装数据。
 */
export async function getSystemMonitorSummary(): Promise<SystemMonitorApi.Summary> {
  return requestClient.get<SystemMonitorApi.Summary>('/monitor/system/summary');
}
