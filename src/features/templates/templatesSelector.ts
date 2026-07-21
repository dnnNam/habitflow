import type { RootState } from '../../state/store';

export const selectTemplates = (state: RootState) => state.templates.items;
export const selectSelectedTemplate = (state: RootState) => state.templates.selectedTemplate;
export const selectTemplateFilters = (state: RootState) => state.templates.filters;
export const selectTemplatesListStatus = (state: RootState) => state.templates.listStatus;
export const selectTemplateDetailStatus = (state: RootState) => state.templates.detailStatus;
export const selectTemplateImportStatus = (state: RootState) => state.templates.importStatus;
export const selectImportingTemplateId = (state: RootState) => state.templates.importingTemplateId;
export const selectImportedTemplateResult = (state: RootState) => state.templates.importedResult;
export const selectTemplatesError = (state: RootState) => state.templates.error;
export const selectTemplateImportError = (state: RootState) => state.templates.importError;
