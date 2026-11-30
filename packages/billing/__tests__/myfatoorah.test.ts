import { createHmac } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MyFatoorahProvider,
  mapTransactionStatus,
  parseWebhookBody,
  signatureBase,
  verifyWebhookSignature,
} from '../src/myfatoorah';

const SECRET = 'whsec_test';
function sign(body: string, secret = SECRET): string {
  return createHmac('sha256', secret).update(body, 'utf8').digest('base64');
}

describe('verifyWebhookSignature', () => {
  it('accepts a correct HMAC-SHA256 base64 signature', () => {
    const body = '{"Data":{"InvoiceId":42}}';
    expect(verifyWebhookSignature(body, sign(body), SECRET)).toBe(true);
  });

  it('rejects a tampered body, wrong secret, or missing header', () => {
    const body = '{"Data":{"InvoiceId":42}}';
    const sig = sign(body);
    expect(verifyWebhookSignature(body + ' ', sig, SECRET)).toBe(false);
    expect(verifyWebhookSignature(body, sign(body, 'other'), SECRET)).toBe(false);
    expect(verifyWebhookSignature(body, undefined, SECRET)).toBe(false);
    expect(verifyWebhookSignature(body, 'not-base64-of-anything', SECRET)).toBe(false);
  });
});

describe('signatureBase', () => {
  // Sample payload and expected string from docs.myfatoorah.com/docs/transaction-data-model
  it("builds MyFatoorah's documented string: sorted key=value pairs, null as empty", () => {
    const data = {
      InvoiceId: 586170,
      InvoiceReference: '2021000184',
      CreatedDate: '04032021211555',
      CustomerReference: '12223444',
      CustomerName: 'Test Webhook',
      CustomerMobile: '96512345678',
      CustomerEmail: 'test@mail.com',
      TransactionStatus: 'SUCCESS',
      PaymentMethod: 'KNET',
      UserDefinedField: null,
      ReferenceId: '106310001097',
      TrackId: '04-03-2021_477336',
      PaymentId: '100202106359084366',
      AuthorizationId: 'B68413',
      InvoiceValueInBaseCurrency: '456.75',
      BaseCurrency: 'KWD',
      InvoiceValueInDisplayCurreny: '456.75',
      DisplayCurrency: 'KWD',
      InvoiceValueInPayCurrency: '456.75',
      PayCurrency: 'KWD',
    };
    expect(signatureBase(data)).toBe(
      'AuthorizationId=B68413,BaseCurrency=KWD,CreatedDate=04032021211555,CustomerEmail=test@mail.com,CustomerMobile=96512345678,CustomerName=Test Webhook,CustomerReference=12223444,DisplayCurrency=KWD,InvoiceId=586170,InvoiceReference=2021000184,InvoiceValueInBaseCurrency=456.75,InvoiceValueInDisplayCurreny=456.75,InvoiceValueInPayCurrency=456.75,PayCurrency=KWD,PaymentId=100202106359084366,PaymentMethod=KNET,ReferenceId=106310001097,TrackId=04-03-2021_477336,TransactionStatus=SUCCESS,UserDefinedField=',
    );
  });
});

describe('mapTransactionStatus', () => {
  it('maps known statuses (case-insensitive) and ignores unknown', () => {
    expect(mapTransactionStatus('SUCCESS')).toBe('subscription.active');
    expect(mapTransactionStatus('Paid')).toBe('subscription.active');
    expect(mapTransactionStatus('CANCELED')).toBe('subscription.canceled');
    expect(mapTransactionStatus('FAILED')).toBe('payment.failed');
    expect(mapTransactionStatus('Expired')).toBe('payment.failed');
    expect(mapTransactionStatus('PENDING')).toBeNull();
  });
});

describe('parseWebhookBody', () => {
  it('reads InvoiceId/status/org/tier from nested Data', () => {
    const body = JSON.stringify({
      Data: {
        InvoiceId: 1234,
        TransactionStatus: 'SUCCESS',
        CustomerReference: 'org_abc',
        UserDefinedField: 'team',
      },
    });
    expect(parseWebhookBody(body)).toEqual({
      invoiceId: '1234',
      status: 'SUCCESS',
      organizationId: 'org_abc',
      tier: 'team',
    });
  });

  it('drops an invalid tier and tolerates a flat payload', () => {
    const body = JSON.stringify({
      InvoiceId: '9',
      InvoiceStatus: 'Paid',
      UserDefinedField: 'enterprise',
    });
    const parsed = parseWebhookBody(body);
    expect(parsed?.invoiceId).toBe('9');
    expect(parsed?.tier).toBeUndefined();
  });

  it('returns null on bad JSON or missing required fields', () => {
    expect(parseWebhookBody('{not json')).toBeNull();
    expect(parseWebhookBody(JSON.stringify({ Data: { InvoiceId: 1 } }))).toBeNull();
  });
});

describe('MyFatoorahProvider', () => {
  const provider = new MyFatoorahProvider({
    apiKey: 'key',
    baseUrl: 'https://apitest.myfatoorah.com',
    webhookSecret: SECRET,
  });

  afterEach(() => vi.restoreAllMocks());

  it('createCheckout sends KWD value derived from integer fils and returns the URL', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ IsSuccess: true, Data: { InvoiceId: 5, InvoiceURL: 'https://pay/5' } }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const res = await provider.createCheckout({
      organizationId: 'org_1',
      tier: 'team',
      successUrl: 'https://app/ok',
      cancelUrl: 'https://app/cancel',
    });

    expect(res).toEqual({ url: 'https://pay/5' });
    const [, init] = fetchMock.mock.calls[0]!;
    const sent = JSON.parse((init as { body: string }).body);
    expect(sent.InvoiceValue).toBe(9); // 9000 fils → 9.000 KWD
    expect(sent.DisplayCurrencyIso).toBe('KWD');
    expect(sent.CustomerReference).toBe('org_1');
    expect(sent.UserDefinedField).toBe('team');
  });

  it('createCheckout refuses a free plan and surfaces gateway errors', async () => {
    const free = await provider.createCheckout({
      organizationId: 'o',
      tier: 'free',
      successUrl: 'a',
      cancelUrl: 'b',
    });
    expect(free).toHaveProperty('error');

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 401, json: async () => ({ Message: 'Unauthorized' }) })),
    );
    const err = await provider.createCheckout({
      organizationId: 'o',
      tier: 'business',
      successUrl: 'a',
      cancelUrl: 'b',
    });
    expect(err).toEqual({ error: 'Unauthorized' });
  });

  it('handleWebhook returns an event only for a validly signed body', async () => {
    const body = JSON.stringify({
      Data: {
        InvoiceId: 77,
        TransactionStatus: 'SUCCESS',
        CustomerReference: 'org_9',
        UserDefinedField: 'business',
      },
    });
    const signature = sign(
      'CustomerReference=org_9,InvoiceId=77,TransactionStatus=SUCCESS,UserDefinedField=business',
    );
    const ok = await provider.handleWebhook({ headers: { 'myfatoorah-signature': signature }, body });
    expect(ok).toEqual({
      type: 'subscription.active',
      organizationId: 'org_9',
      providerSubscriptionId: '77',
      tier: 'business',
    });

    // A signature over the raw body (not the documented string) must be rejected.
    for (const wrong of ['wrong', sign(body)]) {
      const bad = await provider.handleWebhook({ headers: { 'myfatoorah-signature': wrong }, body });
      expect(bad).toBeNull();
    }
  });
});
