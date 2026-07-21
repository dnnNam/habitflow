// src/services/categoriesApi.ts

import { API_ENDPOINTS, apiDelete, apiGet, apiPatch, apiPost, createBearerAuthHeader } from './api';
import type { Category } from '../types/category';

export interface CategoriesListResponse {
  success: boolean;
  data: Category[];
  timestamp: string;
}

export interface CreateCategoryPayload {
  name: string;
  color?: string;
  icon?: string;
}

export interface CreateCategoryResponse {
  success: boolean;
  data: Category;
  timestamp: string;
}

export interface UpdateCategoryPayload {
  name?: string;
  color?: string;
  icon?: string;
}

export type CategoryResponse = CreateCategoryResponse;

export function getCategories(accessToken: string, tokenType = 'Bearer') {
  return apiGet<CategoriesListResponse>(API_ENDPOINTS.categories.list, {
    headers: createBearerAuthHeader(accessToken, tokenType),
  });
}

export function createCategory(
  accessToken: string,
  payload: CreateCategoryPayload,
  tokenType = 'Bearer',
) {
  return apiPost<CreateCategoryResponse, CreateCategoryPayload>(
    API_ENDPOINTS.categories.list,
    payload,
    { headers: createBearerAuthHeader(accessToken, tokenType) },
  );
}

export function updateCategory(
  accessToken: string,
  categoryId: string,
  payload: UpdateCategoryPayload,
  tokenType = 'Bearer',
) {
  return apiPatch<CategoryResponse, UpdateCategoryPayload>(
    API_ENDPOINTS.categories.detail(categoryId),
    payload,
    { headers: createBearerAuthHeader(accessToken, tokenType) },
  );
}

export function deleteCategory(
  accessToken: string,
  categoryId: string,
  tokenType = 'Bearer',
) {
  return apiDelete<CategoryResponse>(API_ENDPOINTS.categories.detail(categoryId), {
    headers: createBearerAuthHeader(accessToken, tokenType),
  });
}
