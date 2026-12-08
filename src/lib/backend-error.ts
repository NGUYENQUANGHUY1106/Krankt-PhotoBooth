type BackendErrorCode =
  | 'AUTH_REQUIRED' | 'AUTH_INVALID' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT'
  | 'VALIDATION_ERROR' | 'RATE_LIMITED' | 'NETWORK_ERROR' | 'BACKEND_ERROR';

const responses = {
  AUTH_REQUIRED: { message: 'Bạn cần đăng nhập.', retryable: false },
  AUTH_INVALID: { message: 'Phiên đăng nhập không hợp lệ.', retryable: false },
  FORBIDDEN: { message: 'Bạn không có quyền thực hiện thao tác này.', retryable: false },
  NOT_FOUND: { message: 'Không tìm thấy dữ liệu yêu cầu.', retryable: false },
  CONFLICT: { message: 'Dữ liệu đã thay đổi. Hãy tải lại trước khi thử lại.', retryable: false },
  VALIDATION_ERROR: { message: 'Dữ liệu không hợp lệ.', retryable: false },
  RATE_LIMITED: { message: 'Quá nhiều yêu cầu. Hãy thử lại sau.', retryable: true },
  NETWORK_ERROR: { message: 'Không kết nối được. Hãy kiểm tra mạng rồi thử lại.', retryable: true },
  BACKEND_ERROR: { message: 'Không thể xử lý yêu cầu lúc này.', retryable: false },
} satisfies Record<BackendErrorCode, { message: string; retryable: boolean }>;

export function toBackendError({ status, code: rawCode }: { status?: number; code?: string }) {
  let code: BackendErrorCode = 'BACKEND_ERROR';
  if (rawCode === 'PGRST301' || rawCode === 'PGRST303') code = 'AUTH_INVALID';
  else if (status === 401) code = 'AUTH_REQUIRED';
  else if (status === 403 || rawCode === '42501') code = 'FORBIDDEN';
  else if (status === 404) code = 'NOT_FOUND';
  else if (status === 409 || rawCode === '23505' || rawCode === '23503') code = 'CONFLICT';
  else if (status === 429) code = 'RATE_LIMITED';
  else if (status === 400 || status === 422 || rawCode?.startsWith('22') || rawCode === '23514') code = 'VALIDATION_ERROR';
  else if (status === 0 || (status === undefined && rawCode === undefined)) code = 'NETWORK_ERROR';
  return { code, ...responses[code] };
}
