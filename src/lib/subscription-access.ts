type SubscriptionAccess = {
  isPremium: boolean;
  subscription: { plan: string; status: string } | null;
};

/** Presentation follows the verified access result, never a payment method or coupon. */
export function hasLifetimeAccess(access: SubscriptionAccess | null | undefined): boolean {
  return access?.isPremium === true &&
    access.subscription?.plan === "vitalicio" &&
    (access.subscription.status === "active" || access.subscription.status === "canceled");
}