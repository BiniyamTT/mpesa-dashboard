export interface User {
  id: string;
  email: string;
  role: string;
}

export interface Transaction {
  id: string;
  type: 'STK_PUSH' | 'B2C';
  amount: number;
  phoneNumber: string;
  accountReference?: string;
  status: 'Success' | 'Failed' | 'Pending' | 'Initiated';
  mpesaTransactionID?: string;
  mpesaCheckoutRequestID?: string;
  initialRequestPayload?: any; // We use 'any' since JSONB structure is complex
  initialResponsePayload?: any;
  callbackPayload?: any;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TokenStatus {
  status: 'Active' | 'Expired';
  token: string | null;
  expiresAt: number;
  humanReadable: string;
}

export interface DashboardStats {
  total: number;
  today: number;
  volume: number;
  successRate: number;
}