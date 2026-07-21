import { API_ENDPOINTS, apiGet, apiPost, createBearerAuthHeader } from './api';
import type {
  CelebrityHabitTemplate,
  ImportTemplateResult,
  TemplateDifficulty,
} from '../types/template';

export interface ApiEnvelope<TData> {
  success: boolean;
  data: TData;
  timestamp: string;
}

export interface TemplateListParams {
  difficulty?: TemplateDifficulty;
  featured?: boolean;
}

export type TemplatesResponse = ApiEnvelope<CelebrityHabitTemplate[]>;
export type TemplateDetailResponse = ApiEnvelope<CelebrityHabitTemplate>;
export type ImportTemplateResponse = ApiEnvelope<ImportTemplateResult>;

export function getTemplates(
  accessToken: string,
  params: TemplateListParams = {},
  tokenType = 'Bearer',
) {
  return apiGet<TemplatesResponse>(API_ENDPOINTS.templates.list, {
    headers: createBearerAuthHeader(accessToken, tokenType),
    params,
  });
}

export function getTemplateDetail(
  accessToken: string,
  templateId: string,
  tokenType = 'Bearer',
) {
  return apiGet<TemplateDetailResponse>(API_ENDPOINTS.templates.detail(templateId), {
    headers: createBearerAuthHeader(accessToken, tokenType),
  });
}

export function importTemplate(
  accessToken: string,
  templateId: string,
  tokenType = 'Bearer',
) {
  return apiPost<ImportTemplateResponse, Record<string, never>>(
    API_ENDPOINTS.templates.import(templateId),
    {},
    {
      headers: createBearerAuthHeader(accessToken, tokenType),
    },
  );
}
