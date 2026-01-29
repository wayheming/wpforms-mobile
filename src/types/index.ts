// API Response Types

export interface Form {
  id: number;
  title: string;
  status: string;
  created: string;
  modified: string;
  author: number;
}

export interface FormDetail extends Form {
  settings: FormSettings;
  fields: FormField[];
}

export interface FormSettings {
  form_title: string;
  form_desc: string;
  submit_text: string;
  ajax_submit: boolean;
  honeypot: boolean;
  antispam: boolean;
}

export interface FormField {
  id: number;
  type: string;
  label: string;
  description: string;
  required: boolean;
  size: string;
}

export interface FormStats {
  form_id: number;
  total_entries: number;
  unread_entries: number;
  starred_entries: number;
  entries_available: boolean;
}

export interface EntryField {
  id: number;
  name: string;
  value: string;
  type: string;
}

export interface EntrySummary {
  id: number;
  form_id: number;
  date: string;
  status: string;
  viewed: boolean;
  starred: boolean;
  fields?: EntryField[];
}

export interface EntryDetail extends EntrySummary {
  modified: string;
  ip_address: string;
  fields: EntryField[];
}

// API Response Wrappers

export interface ListFormsResponse {
  forms: Form[];
  total: string | number;
}

export interface GetFormResponse extends FormDetail {}

export interface GetFormStatsResponse extends FormStats {}

export interface GetEntrySummariesResponse {
  entries: EntrySummary[];
  total: number;
  form_id: number;
}

export interface GetEntryResponse extends EntryDetail {}

export interface SearchEntriesResponse {
  entries: EntrySummary[];
  total: number;
  total_pages: number;
  page: number;
  limit: number;
}

// App Types - Multi-site support

export interface Site {
  id: string;
  name: string;
  url: string;
  username: string;
  appPassword: string;
  addedAt: string;
  lastSync?: string;
  color?: string;
}

export interface Credentials {
  siteUrl: string;
  username: string;
  appPassword: string;
}

export interface ApiError {
  code: string;
  message: string;
  data?: any;
}

// Dashboard Types

export interface DashboardStats {
  totalForms: number;
  totalEntries: number;
  unreadEntries: number;
  starredEntries: number;
  entriesThisWeek: number;
  entriesThisMonth: number;
}

export interface EntryByDate {
  date: string;
  count: number;
}

// Filter Types

export type EntryFilter = 'all' | 'unread' | 'starred';
