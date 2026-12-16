import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { RazorpayGatewayAdapter } from "../payments/razorpay";
import {
  createOrderPayloadSchema,
  normalizeDob,
  normalizeIndianMobile,
} from "../registrations/schemas";

describe("Razorpay Gateway Adapter & Registration Schemas", () => {
  it("verifies checkout HMAC-SHA256 signatures timing-safely and rejects tampering", () => {
    const adapter = new RazorpayGatewayAdapter({
      keyId: "rzp_test_1234567890",
      keySecret: "test_secret_abcdef123456",
      webhookSecret: "whsec_test_987654",
    });

    expect(adapter.isConfigured()).toBe(true);
    expect(adapter.getMode()).toBe("test");

    const orderId = "order_Test123";
    const paymentId = "pay_Test456";
    const validSig = crypto
      .createHmac("sha256", "test_secret_abcdef123456")
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(adapter.verifyCheckoutSignature({ orderId, paymentId, signature: validSig })).toBe(true);
    expect(
      adapter.verifyCheckoutSignature({
        orderId,
        paymentId,
        signature: validSig.slice(0, -1) + (validSig.endsWith("a") ? "b" : "a"),
      })
    ).toBe(false);
  });

  it("verifies raw webhook body HMAC signatures and reports unconfigured cleanly", () => {
    const adapter = new RazorpayGatewayAdapter({
      keyId: "rzp_test_1234567890",
      keySecret: "test_secret_abcdef123456",
      webhookSecret: "whsec_test_987654",
    });
    const rawBody = JSON.stringify({ event: "payment.captured", payload: {} });
    const sig = crypto.createHmac("sha256", "whsec_test_987654").update(rawBody).digest("hex");

    expect(adapter.verifyWebhookSignature(rawBody, sig)).toBe(true);
    expect(adapter.verifyWebhookSignature(`${rawBody} `, sig)).toBe(false);
    expect(adapter.verifyWebhookSignature(rawBody, null)).toBe(false);

    const unconfigured = new RazorpayGatewayAdapter({ keyId: "", keySecret: "", webhookSecret: "" });
    expect(unconfigured.isConfigured()).toBe(false);
    expect(unconfigured.getMode()).toBe("unconfigured");
  });

  it("normalizes Indian mobile numbers, rejects missing gender, and accepts optional email", () => {
    expect(normalizeIndianMobile("9876543210")).toBe("+919876543210");
    expect(normalizeIndianMobile("+91 98765 43210")).toBe("+919876543210");
    expect(normalizeIndianMobile("12345")).toBeNull();
    expect(normalizeDob("2005-08-19")).toBe("2005-08-19");
    expect(normalizeDob("1980-01-01")).toBeNull();

    const missingGender = createOrderPayloadSchema.safeParse({
      fullName: "Aarav Kumar",
      dob: "2005-08-19",
      mobile: "9876543210",
      email: "",
      collegeId: 1,
      department: "B.E. CSE",
      yearOfStudy: "3rd Year",
      eventSlugs: ["solo-singing"],
      consentAccepted: true,
      consentVersion: "2027-v1",
    });
    expect(missingGender.success).toBe(false);

    const validOptionalEmail = createOrderPayloadSchema.safeParse({
      fullName: "Aarav Kumar",
      dob: "2005-08-19",
      gender: "male",
      mobile: "9876543210",
      email: "",
      collegeId: 1,
      department: "B.E. CSE",
      yearOfStudy: "3rd Year",
      eventSlugs: ["solo-singing"],
      consentAccepted: true,
      consentVersion: "2027-v1",
    });
    expect(validOptionalEmail.success).toBe(true);
  });
});
