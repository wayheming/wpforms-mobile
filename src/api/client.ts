import {
  Credentials,
  ListFormsResponse,
  GetFormResponse,
  GetFormStatsResponse,
  GetEntrySummariesResponse,
  GetEntryResponse,
  SearchEntriesResponse,
} from '../types';

const BASE_PATH = '/wp-json/wp-abilities/v1/abilities';

export class WPFormsAPI {
  private credentials: Credentials;

  constructor(credentials: Credentials) {
    this.credentials = credentials;
  }

  private getBaseUrl(): string {
    let url = this.credentials.siteUrl.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    if (url.endsWith('/')) {
      url = url.slice(0, -1);
    }
    return url;
  }

  private getAuthHeader(): string {
    const { username, appPassword } = this.credentials;
    const encoded = btoa(`${username}:${appPassword}`);
    return `Basic ${encoded}`;
  }

  private buildUrl(ability: string, params?: Record<string, any>): string {
    const base = `${this.getBaseUrl()}${BASE_PATH}/${ability}/run`;

    if (!params || Object.keys(params).length === 0) {
      return base;
    }

    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        searchParams.append(`input[${key}]`, String(value));
      }
    }

    return `${base}?${searchParams.toString()}`;
  }

  private async request<T>(ability: string, params?: Record<string, any>): Promise<T> {
    const url = this.buildUrl(ability, params);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': this.getAuthHeader(),
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // Test connection
  async testConnection(): Promise<boolean> {
    try {
      await this.listForms({ limit: 1 });
      return true;
    } catch {
      return false;
    }
  }

  // Forms
  async listForms(params?: {
    status?: 'publish' | 'draft' | 'trash';
    limit?: number;
    offset?: number;
  }): Promise<ListFormsResponse> {
    return this.request<ListFormsResponse>('wpforms/list-forms', params);
  }

  async getForm(formId: number, includeFields = true): Promise<GetFormResponse> {
    return this.request<GetFormResponse>('wpforms/get-form', {
      form_id: formId,
      include_fields: includeFields,
    });
  }

  async getFormStats(formId: number): Promise<GetFormStatsResponse> {
    return this.request<GetFormStatsResponse>('wpforms/get-form-stats', {
      form_id: formId,
    });
  }

  // Entries
  async getEntrySummaries(params: {
    form_id: number;
    limit?: number;
    offset?: number;
    type?: '' | 'read' | 'unread' | 'starred';
    status?: '' | 'partial' | 'abandoned' | 'spam' | 'trash';
    include_fields?: boolean;
  }): Promise<GetEntrySummariesResponse> {
    return this.request<GetEntrySummariesResponse>('wpforms/get-entry-summaries', params);
  }

  async getEntry(entryId: number, includeFields = true): Promise<GetEntryResponse> {
    return this.request<GetEntryResponse>('wpforms/get-entry', {
      entry_id: entryId,
      include_fields: includeFields,
    });
  }

  async searchEntries(params: {
    form_id?: number;
    search?: string;
    date_from?: string;
    date_to?: string;
    type?: '' | 'read' | 'unread' | 'starred';
    status?: '' | 'partial' | 'abandoned' | 'spam' | 'trash';
    limit?: number;
    page?: number;
    orderby?: 'entry_id' | 'date' | 'status';
    order?: 'ASC' | 'DESC';
    include_fields?: boolean;
  }): Promise<SearchEntriesResponse> {
    return this.request<SearchEntriesResponse>('wpforms/search-entries', params);
  }
}
