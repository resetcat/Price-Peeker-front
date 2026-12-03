/**
 * Single place that describes the shops and the store-type switch in the header.
 *
 * Adding a new store type (e.g. Aptiekas / pharmacy):
 *   1. add its shops to SHOPS with `type: 'pharmacy'`
 *   2. uncomment the 'pharmacy' entry in SHOP_TYPES (its texts already exist
 *      in src/app/i18n/*.json as shopType.pharmacy)
 * The header switch, shop tags, loyalty-card labels and filter chips pick it up
 * automatically — no template or Tailwind changes needed.
 */

export type ShopTypeId = 'grocery' | 'spirit' | 'pharmacy';
export type ShopTypeIcon = 'basket' | 'bottle' | 'pill';

export interface ShopInfo {
  id: number;
  name: string;
  type: ShopTypeId;
  /** Brand colour used for the shop tag. */
  color: string;
  /** Text colour on the tag; defaults to white. */
  ink?: string;
  /** Loyalty card name for card-only prices, e.g. "R" → "Tikai ar R-karti" / "Only with R card". */
  loyaltyCard?: string;
}

export interface ShopType {
  id: ShopTypeId;
  /** Translation key, e.g. 'shopType.grocery' (texts in src/app/i18n/*.json). */
  labelKey: string;
  icon: ShopTypeIcon;
}

export const SHOPS: ShopInfo[] = [
  { id: 1, name: 'R-shop', type: 'grocery', color: '#b70f15', loyaltyCard: 'R' },
  { id: 2, name: 'M-shop', type: 'grocery', color: '#1b458f', loyaltyCard: 'M' },
  { id: 10, name: 'S&V-shop', type: 'spirit', color: '#e53011' },
  // LB-shop (11) is switched off in the backend (DISABLED_SHOPS): lbveikali.lv
  // now puts every visitor through a bot check. To bring it back, add here:
  // { id: 11, name: 'LB-shop', type: 'spirit', color: '#f29300', ink: '#1a1206' },
  { id: 12, name: 'V-shop', type: 'spirit', color: '#862149' },
  { id: 13, name: 'AO-shop', type: 'spirit', color: '#990044' },
  { id: 14, name: 'SA-shop', type: 'spirit', color: '#c04c0c' },
  // Pharmacies. Mēness aptieka and Euroaptieka card prices use the general
  // "loyalty card only" label; BENU's card is the BENU card.
  { id: 20, name: 'MA-shop', type: 'pharmacy', color: '#001242' },
  { id: 21, name: 'B-shop', type: 'pharmacy', color: '#3b8003', loyaltyCard: 'BENU' },
  { id: 22, name: 'IA-shop', type: 'pharmacy', color: '#2f8375' },
  { id: 23, name: 'EA-shop', type: 'pharmacy', color: '#018542' },
];

export const SHOP_TYPES: ShopType[] = [
  { id: 'grocery', labelKey: 'shopType.grocery', icon: 'basket' },
  { id: 'spirit', labelKey: 'shopType.spirit', icon: 'bottle' },
  { id: 'pharmacy', labelKey: 'shopType.pharmacy', icon: 'pill' },
];

const FALLBACK_SHOP_COLOR = '#6e6175';

export function getShop(id: number): ShopInfo {
  return (
    SHOPS.find((shop) => shop.id === id) ?? {
      id,
      name: 'Veikals',
      type: 'grocery',
      color: FALLBACK_SHOP_COLOR,
    }
  );
}

/** False for shops not listed above, such as a switched-off one. */
export function isShopOfType(id: number, type: ShopTypeId): boolean {
  return SHOPS.some((shop) => shop.id === id && shop.type === type);
}

export function getShopIds(type: ShopTypeId): number[] {
  return SHOPS.filter((shop) => shop.type === type).map((shop) => shop.id);
}
