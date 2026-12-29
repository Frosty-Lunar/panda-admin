import type { LoginLogApi } from './monitor/login-log';
import type { SystemMonitorApi } from './monitor/system';

import { toFiniteNumber } from '@panda/utils';

import { requestClient } from '#/api/request';

export namespace DashboardApi {
  export type NumericValue = number | string;

  export interface CardItem {
    totalValue: number;
    value: number;
  }

  export interface OverviewData {
    announcements: CardItem;
    logins: CardItem;
    user: CardItem;
    visits: CardItem;
  }

  export interface TrendsData {
    successData: number[];
    failedData: number[];
  }

  export interface TimeSeriesItem {
    period: string;
    value: number;
  }

  export interface PieItem {
    name: string;
    value: number;
  }

  export interface AnalysisData {
    browserDistribution: PieItem[];
    loginPlatformDistribution: PieItem[];
    monthlyVisits: TimeSeriesItem[];
    overview: OverviewData;
    requestMethodDistribution: PieItem[];
    trends: TrendsData;
  }

  export interface WorkspaceData {
    loginLogs: LoginLogApi.LoginLog[];
    systemInfo?: SystemMonitorApi.Summary;
  }

  export interface RawCardItem {
    totalValue: NumericValue;
    value: NumericValue;
  }

  export interface RawTimeSeriesItem {
    period: string;
    value: NumericValue;
  }

  export interface RawAnalysisData {
    browserDistribution: Array<{ name: string; value: NumericValue }>;
    loginPlatformDistribution: Array<{ name: string; value: NumericValue }>;
    monthlyVisits: RawTimeSeriesItem[];
    overview: {
      announcements: RawCardItem;
      logins: RawCardItem;
      user: RawCardItem;
      visits: RawCardItem;
    };
    requestMethodDistribution: Array<{ name: string; value: NumericValue }>;
    trends: {
      failedData: NumericValue[];
      successData: NumericValue[];
    };
  }
}

function normalizeCardItem(
  item: DashboardApi.RawCardItem,
): DashboardApi.CardItem {
  return {
    totalValue: toFiniteNumber(item.totalValue),
    value: toFiniteNumber(item.value),
  };
}

function normalizeNumberList(values: DashboardApi.NumericValue[]): number[] {
  return values.map((value) => toFiniteNumber(value));
}

function normalizePieItems(
  items: Array<{ name: string; value: DashboardApi.NumericValue }>,
): DashboardApi.PieItem[] {
  return items.map((item) => ({
    name: item.name,
    value: toFiniteNumber(item.value),
  }));
}

function normalizeTimeSeriesItems(
  items: DashboardApi.RawTimeSeriesItem[],
): DashboardApi.TimeSeriesItem[] {
  return items.map((item) => ({
    period: item.period,
    value: toFiniteNumber(item.value),
  }));
}

/** 将后端 Long 字符串统计值转换为卡片和图表可用的 number。 */
export function normalizeAnalysisData(
  data: DashboardApi.RawAnalysisData,
): DashboardApi.AnalysisData {
  return {
    browserDistribution: normalizePieItems(data.browserDistribution),
    loginPlatformDistribution: normalizePieItems(
      data.loginPlatformDistribution,
    ),
    monthlyVisits: normalizeTimeSeriesItems(data.monthlyVisits),
    overview: {
      announcements: normalizeCardItem(data.overview.announcements),
      logins: normalizeCardItem(data.overview.logins),
      user: normalizeCardItem(data.overview.user),
      visits: normalizeCardItem(data.overview.visits),
    },
    requestMethodDistribution: normalizePieItems(
      data.requestMethodDistribution,
    ),
    trends: {
      successData: normalizeNumberList(data.trends.successData),
      failedData: normalizeNumberList(data.trends.failedData),
    },
  };
}

/** 获取仪表盘分析真实数据。 */
export async function getAnalysisData() {
  const data = await requestClient.get<DashboardApi.RawAnalysisData>(
    '/dashboard/analysis',
  );
  return normalizeAnalysisData(data);
}

/**
 * 获取工作台聚合数据：当前用户最近登录动态 + 系统信息摘要一次返回，
 * 替代此前 login-log/page 与 monitor/system/summary 两次独立请求。
 */
export async function getWorkspaceData() {
  return requestClient.get<DashboardApi.WorkspaceData>('/dashboard/workspace');
}
