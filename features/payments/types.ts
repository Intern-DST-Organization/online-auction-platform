export type PaymentGatewayType =
  | 'online_qr'
  | 'ewallet'
  | 'card_gateway'
  | 'offline';

export type PaymentEnvironment = 'production' | 'sandbox' | 'offline';

export type PaymentConnectionStatus = 'connected' | 'untested' | 'no_api';

export type PaymentGatewayStatus = 'active' | 'inactive' | 'unconfigured';

export interface PaymentGatewayItem {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  gatewayType: PaymentGatewayType;
  environment: PaymentEnvironment;
  connectionStatus: PaymentConnectionStatus;
  status: PaymentGatewayStatus;
  isEnabled: boolean;
  displayOrder: number;
  description: string;
}
