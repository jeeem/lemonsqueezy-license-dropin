import type { StoredLicenseKey } from "../src/types.js";

export function makeKey(overrides: Partial<StoredLicenseKey> = {}): StoredLicenseKey {
  return {
    id: 1,
    key: "38b1460a-5104-4067-a91d-77b872934d51",
    status: "inactive",
    activation_limit: 2,
    activation_usage: 0,
    created_at: "2024-05-24T14:15:07.000000Z",
    expires_at: null,
    disabled: false,
    subscription_active: true,
    store_id: 1,
    order_id: 2,
    order_item_id: 3,
    product_id: 4,
    product_name: "Lemonade",
    variant_id: 5,
    variant_name: "Default",
    customer_id: 6,
    customer_name: "John Doe",
    customer_email: "john@example.com",
    instances: [],
    ...overrides,
  };
}
