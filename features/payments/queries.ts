import { createClient } from '@/lib/supabase/server';
import type { PaymentGatewayItem } from './types';

interface RawPaymentGatewayRow {
  id: string;
  code: string;
  name: string;
  subtitle: string | null;
  gateway_type: PaymentGatewayItem['gatewayType'];
  environment: PaymentGatewayItem['environment'];
  connection_status: PaymentGatewayItem['connectionStatus'];
  status: PaymentGatewayItem['status'];
  is_enabled: boolean;
  display_order: number;
  description: string | null;
}

function mapGatewayRow(row: RawPaymentGatewayRow): PaymentGatewayItem {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    subtitle: row.subtitle ?? '',
    gatewayType: row.gateway_type,
    environment: row.environment,
    connectionStatus: row.connection_status,
    status: row.status,
    isEnabled: row.is_enabled,
    displayOrder: row.display_order,
    description: row.description ?? '',
  };
}

export async function getAdminPaymentGateways(): Promise<PaymentGatewayItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('payment_gateways')
    .select(
      'id, code, name, subtitle, gateway_type, environment, connection_status, status, is_enabled, display_order, description',
    )
    .order('display_order', { ascending: true });

  if (error || !data) {
    return [];
  }

  return (data as unknown as RawPaymentGatewayRow[]).map(mapGatewayRow);
}

export async function getActivePaymentGateways(): Promise<PaymentGatewayItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('payment_gateways')
    .select(
      'id, code, name, subtitle, gateway_type, environment, connection_status, status, is_enabled, display_order, description',
    )
    .eq('is_enabled', true)
    .eq('status', 'active')
    .neq('environment', 'sandbox')
    .order('display_order', { ascending: true });

  if (error || !data) {
    return [];
  }

  return (data as unknown as RawPaymentGatewayRow[]).map(mapGatewayRow);
}
