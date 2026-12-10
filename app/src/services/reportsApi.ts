import { apiFetch } from './apiClient';
import { reportSchema } from './schemas';

export type ReportTargetType = 'listing' | 'response' | 'user';

export type Report = {
  id: string;
  fromUid: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  mahalleId?: string;
  createdAt: number;
};

export async function createReport(body: {
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
}): Promise<Report> {
  return apiFetch('/v1/reports', { method: 'POST', body, schema: reportSchema });
}
