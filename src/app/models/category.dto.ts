export interface CategoryDTO {
  id: number;
  name: string;
  /** Shops with a page for this category, e.g. [20, 21] for pharmacies. */
  shops?: number[];
}

export interface ParentCategoryDTO {
  id: number;
  name: string;
  categories: CategoryDTO[];
}

export interface CategoryUrlDTO {
  url: string;
  shop: ShopDTO;
}

export interface ShopDTO {
  id: number;
  name: string;
}
