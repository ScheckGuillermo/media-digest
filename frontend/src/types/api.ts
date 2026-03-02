export interface ApiResponse<T> {
  data: T;
}

export interface PaginatedData<T> {
  data: T[];
  total: number;
}

export interface ApiError {
  statusCode: number;
  message: string;
  error?: string;
  timestamp?: string;
  path?: string;
}

export interface HealthResponse {
  status: string;
  database: string;
  uptime: number;
  version: string;
}
