export interface CreateGatewayOrderInput {
  amountPaise: number;
  currency: "INR";
  receipt: string;
  notes: Record<string, string>;
}

export interface CreateGatewayOrderResult {
  gatewayOrderId: string;
  amountPaise: number;
  currency: "INR";
  status: string;
}

export interface CheckoutSignatureInput {
  orderId: string;
  paymentId: string;
  signature: string;
}

export interface GatewayPaymentRecord {
  id: string;
  status: string;
  amountPaise: number;
  method?: string;
  createdAt?: number;
}

export type PaymentGatewayMode = "test" | "live" | "unconfigured";

export interface PaymentGatewayAdapter {
  readonly name: string;
  isConfigured(): boolean;
  getMode(): PaymentGatewayMode;
  getPublicKeyId(): string | null;
  createOrder(input: CreateGatewayOrderInput): Promise<CreateGatewayOrderResult>;
  verifyCheckoutSignature(input: CheckoutSignatureInput): boolean;
  verifyWebhookSignature(rawBody: string | Buffer, signature: string | null): boolean;
  fetchOrderPayments(gatewayOrderId: string): Promise<GatewayPaymentRecord[]>;
}
