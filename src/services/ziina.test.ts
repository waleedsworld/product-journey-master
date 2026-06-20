import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// The Ziina service reads its API key from the Supabase `secrets` table via
// `maybeSingle()`, so we mock the client to control what that lookup returns.
const maybeSingle = vi.fn();
const eq = vi.fn(() => ({ maybeSingle }));
const select = vi.fn(() => ({ eq }));
const from = vi.fn(() => ({ select }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: (...args: unknown[]) => from(...args) },
}));

import { createPaymentIntent } from "./ziina";

const baseParams = {
  amount: 1000,
  message: "Test order",
  successUrl: "https://example.com/success",
  cancelUrl: "https://example.com/cancel",
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("createPaymentIntent", () => {
  it("throws when the API key is missing from secrets", async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });

    await expect(createPaymentIntent(baseParams)).rejects.toThrow(
      "Ziina API key not found in secrets"
    );
  });

  it("throws when the secrets lookup errors", async () => {
    maybeSingle.mockResolvedValue({ data: null, error: new Error("db down") });

    await expect(createPaymentIntent(baseParams)).rejects.toThrow(
      "Failed to retrieve Ziina API key"
    );
  });

  it("posts to the Ziina API with the resolved key and returns the payment intent", async () => {
    maybeSingle.mockResolvedValue({ data: { value: "sk_test_123" }, error: null });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "pi_1", redirect_url: "https://pay.ziina/x" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await createPaymentIntent({ ...baseParams, currencyCode: "AED" });

    expect(result).toEqual({ id: "pi_1", redirect_url: "https://pay.ziina/x" });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api-v2.ziina.com/api/payment_intent");
    expect(options.method).toBe("POST");
    expect(options.headers.Authorization).toBe("Bearer sk_test_123");

    const body = JSON.parse(options.body);
    expect(body).toMatchObject({
      amount: 1000,
      currency_code: "AED",
      message: "Test order",
      success_url: "https://example.com/success",
      cancel_url: "https://example.com/cancel",
      test: true,
    });
  });

  it("defaults to USD and test mode when not specified", async () => {
    maybeSingle.mockResolvedValue({ data: { value: "sk_test_123" }, error: null });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "pi_2" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await createPaymentIntent(baseParams);

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.currency_code).toBe("USD");
    expect(body.test).toBe(true);
  });

  it("surfaces the Ziina API error message on a failed response", async () => {
    maybeSingle.mockResolvedValue({ data: { value: "sk_test_123" }, error: null });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ message: "Invalid amount" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(createPaymentIntent(baseParams)).rejects.toThrow("Invalid amount");
  });
});
