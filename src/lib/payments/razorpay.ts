import crypto from "node:crypto";
import { getEnv } from "@/lib/env";
import type {
  CheckoutSignatureInput,
  CreateGatewayOrderInput,
  CreateGatewayOrderResult,
  GatewayPaymentRecord,
  PaymentGatewayAdapter,
  PaymentGatewayMode,
} from "./gateway";

function safeHmacCompare(secret: string, payload: string | Buffer, providedHex: string): boolean {
  if (!secret || !providedHex) return false;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(providedHex.trim().toLowerCase(), "utf8");
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export class RazorpayGatewayAdapter implements PaymentGatewayAdapter {
  readonly name = "razorpay";

  constructor(
    private readonly overrides?: {
      keyId?: string;
      keySecret?: string;
      webhookSecret?: string;
    }
  ) {}

  private resolveCreds() {
    const env = getEnv();
    return {
      keyId: this.overrides?.keyId ?? env.RAZORPAY_KEY_ID ?? "",
      keySecret: this.overrides?.keySecret ?? env.RAZORPAY_KEY_SECRET ?? "",
      webhookSecret: this.overrides?.webhookSecret ?? env.RAZORPAY_WEBHOOK_SECRET ?? "",
      paymentMode: env.PAYMENT_MODE,
    };
  }

  isConfigured(): boolean {
    const { keyId, keySecret } = this.resolveCreds();
    return Boolean(keyId && keySecret);
  }

  getMode(): PaymentGatewayMode {
    const { keyId, keySecret, paymentMode } = this.resolveCreds();
    if (!keyId || !keySecret) return "unconfigured";
    if (keyId.startsWith("rzp_live_") && paymentMode === "live") return "live";
    return "test";
  }

  getPublicKeyId(): string | null {
    const { keyId } = this.resolveCreds();
    return keyId || null;
  }

  private getAuthHeader(): string {
    const { keyId, keySecret } = this.resolveCreds();
    if (!keyId || !keySecret) {
      throw new Error("Razorpay API credentials are not configured.");
    }
    return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
  }

  async createOrder(input: CreateGatewayOrderInput): Promise<CreateGatewayOrderResult> {
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: this.getAuthHeader(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: input.amountPaise,
        currency: input.currency,
        receipt: input.receipt.slice(0, 40),
        notes: input.notes,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Razorpay order creation failed (${res.status}): ${errText.slice(0, 200)}`);
    }

    const json = (await res.json()) as {
      id: string;
      amount: number;
      currency: "INR";
      status: string;
    };

    return {
      gatewayOrderId: json.id,
      amountPaise: Number(json.amount),
      currency: json.currency ?? "INR",
      status: json.status ?? "created",
    };
  }

  verifyCheckoutSignature(input: CheckoutSignatureInput): boolean {
    const { keySecret } = this.resolveCreds();
    if (!keySecret || !input.orderId || !input.paymentId || !input.signature) {
      return false;
    }
    return safeHmacCompare(keySecret, `${input.orderId}|${input.paymentId}`, input.signature);
  }

  verifyWebhookSignature(rawBody: string | Buffer, signature: string | null): boolean {
    const { webhookSecret } = this.resolveCreds();
    if (!webhookSecret || !signature) return false;
    return safeHmacCompare(webhookSecret, rawBody, signature);
  }

  async fetchOrderPayments(gatewayOrderId: string): Promise<GatewayPaymentRecord[]> {
    const res = await fetch(
      `https://api.razorpay.com/v1/orders/${encodeURIComponent(gatewayOrderId)}/payments`,
      {
        method: "GET",
        headers: { Authorization: this.getAuthHeader() },
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Razorpay fetch payments failed (${res.status}): ${errText.slice(0, 200)}`);
    }

    const json = (await res.json()) as {
      items?: Array<{
        id: string;
        status: string;
        amount: number;
        method?: string;
        created_at?: number;
      }>;
    };

    return (json.items ?? []).map((item) => ({
      id: item.id,
      status: item.status,
      amountPaise: Number(item.amount),
      method: item.method,
      createdAt: item.created_at,
    }));
  }
}

let cachedAdapter: PaymentGatewayAdapter | null = null;

export function getPaymentGateway(): PaymentGatewayAdapter {
  if (!cachedAdapter) {
    cachedAdapter = new RazorpayGatewayAdapter();
  }
  return cachedAdapter;
}
