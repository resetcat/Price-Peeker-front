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
  /** How many pieces a weighed pack holds ("Burgeru maizītes 4gab. 300g"). */
  pieces?: number;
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
  /** Grocery: words written in capitals, which name the producer ("STABURADZE"). */
  brandWords?: string[];
  /** Price per kg, litre or piece as the shop lists it. */
  unitPrice?: number;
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
    /** Sliced bread or cheese, which only some shops mention. */
    sliced?: 'yes';
    /** UHT milk or cream, which only some shops mention. */
    uht?: 'yes';
    /** Drinking yogurt, which only some shops call "dzeramais". */
    drinkable?: 'yes';
    /** Sausages: boiled, hot-smoked, cold-smoked, semi-smoked, semi-dried or dried. */
    processing?: string;
    /** Cooking oil: refined ("rafinēta") or not ("nerafinēta", "pirmā spieduma"), which only some shops say. */
    refined?: 'yes' | 'no';
    /** Nuts and seeds: roasted ("grauzdēti", "cepti"), which only some shops say. */
    roasted?: 'yes';
    /** Drinks: sparkling, lightly sparkling or still, which only some shops say. */
    carbonation?: string;
    /** Wine: white, red or rose, which only some shops say ("B.v.", "S.v.", "balts"). */
    wineColour?: string;
    /** Toiletries for men or women, which only some shops say ("vīriešiem", "Men"). */
    gender?: string;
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
    pieces?: number;
  };
}
