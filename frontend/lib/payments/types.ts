export type StripeConfig = {
  enabled: boolean;
  publishableKey: string;
  secretKey: string;
  webhookSecret: string;
  currency: string;
};

export const DEFAULT_STRIPE_CONFIG: StripeConfig = {
  enabled: false,
  publishableKey: "",
  secretKey: "",
  webhookSecret: "",
  currency: "EUR",
};
