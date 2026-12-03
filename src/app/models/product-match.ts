import { ProductDto } from './products.dto';

export type ProductMatchKind = 'product' | 'produce' | 'alcohol';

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

export interface ProduceSizeRange {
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
  sizeRange?: ProduceSizeRange;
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
    drinkType?: string;
    volume?: number;
    drainedWeight?: number;
  };
}
