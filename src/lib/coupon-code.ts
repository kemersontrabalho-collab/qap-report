export const COUPON_CODE_PATTERN = /^QAP[A-F0-9]{32}$/;

export function normalizeCouponCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}