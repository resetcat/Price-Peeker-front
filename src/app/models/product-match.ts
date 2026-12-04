import { ProductDto } from './products.dto';

export type ProductMatchKind = 'product' | 'produce' | 'alcohol' | 'pharmacy';

export interface ProductResultGroup {
  offers: ProductDto[];
  kind: ProductMatchKind;
}

export interface ProductPack {
  unit: string;
  count: number;
  amount: number;
}

export interface ProductPackDetails {
  pack: ProductPack;
  volume?: number;
  drainedWeight?: number;
}

export interface ProductSizeRange {
  minimum: number;
  maximum: number | null;
}

export interface ProductMatchCandidate {
  product: ProductDto;
  key: string;
  kind: ProductMatchKind;
  /** Name words, sorted and without repeats (see ProductMatcherService.nameTokens). */
  tokens?: string[];
  /** Kind and pack size: listings that could match with slightly different names. */
  similarityKey?: string;
  /** Alcohol strength in percent. */
  strength?: number;
  sizeRange?: ProductSizeRange;
  variant: {
    packaging?: string;
    grade?: string;
    origin?: string;
    sizeLabel?: string;
    sizeCode?: string;
    /** A percentage only some shops give, such as fat content: "82%". */
    percentage?: string;
    /** A product number only some shops give, such as pasta "Nr.15". */
    productNumber?: string;
    babyAgeMonths?: number;
    layers?: number;
    washes?: number;
    drinkType?: string;
    giftBoxMaterial?: string;
    /** Pharmacy: capsule, tablet, pastille, gummy or powder. */
    form?: string;
    /** Pharmacy: a dose only some shops give, such as "1000mg". */
    dose?: string;
    /** Pharmacy: a flavour only some shops give, such as "ar citronu garšu" (word stems). */
    flavor?: string;
    /** Pharmacy: "zivju eļļa", which only some shops add to the name. */
    fishOil?: 'yes';
    volume?: number;
    drainedWeight?: number;
  };
}
