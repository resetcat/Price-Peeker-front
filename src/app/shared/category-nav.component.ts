import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  EventEmitter,
  inject,
  Input,
  OnInit,
  Output,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { combineLatest } from 'rxjs';
import { categoryParams } from '../config/search-params';
import { isShopOfType, SHOP_TYPES, ShopTypeId } from '../config/shops.config';
import { LanguageService } from '../i18n/language.service';
import { CategoryDTO, ParentCategoryDTO } from '../models/category.dto';
import { CategoryService } from '../services/category.service';
import { ProductsService } from '../services/products.service';

const SALE_CATEGORY = 'Akcijas';
const PINNED_CATEGORIES = [SALE_CATEGORY];

/** Category list used in the desktop sidebar and the mobile drawer. */
@Component({
    selector: 'app-category-nav',
    templateUrl: './category-nav.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class CategoryNavComponent implements OnInit {
  @Input() showTitle = true;
  @Output() selected = new EventEmitter<number>();

  categories: ParentCategoryDTO[] = [];
  loading = true;
  error = false;
  activeId$ = this.productService.categoryId.asObservable();
  private expanded = new Set<number>();
  private shopType: ShopTypeId = SHOP_TYPES[0].id;
  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private categoryService: CategoryService,
    private productService: ProductsService,
    private router: Router,
    public lang: LanguageService
  ) {}

  ngOnInit(): void {
    // The list follows the store type picked in the header.
    combineLatest([this.categoryService.getAllCategories(), this.productService.shopType])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ([categories, type]) => {
          this.shopType = type;
          this.categories = this.reorderCategories(this.forShopType(categories, type));
          // A store type with a single group (Alkohols) shows it opened.
          if (this.categories.length === 1) {
            this.expanded.add(this.categories[0].id);
          }
          this.loading = false;
        },
        error: (error) => {
          console.error('Failed to fetch categories', error);
          this.error = true;
          this.loading = false;
        },
      });
  }

  isSale(category: CategoryDTO): boolean {
    return category.name === SALE_CATEGORY;
  }

  hasChildren(category: ParentCategoryDTO): boolean {
    return !!category.categories && category.categories.length > 0;
  }

  isExpanded(category: ParentCategoryDTO): boolean {
    return this.expanded.has(category.id);
  }

  toggle(category: ParentCategoryDTO) {
    if (this.expanded.has(category.id)) {
      this.expanded.delete(category.id);
    } else {
      this.expanded.add(category.id);
    }
  }

  select(category: CategoryDTO) {
    // The results page loads it from the URL (/?category=12).
    this.router.navigate(['/'], {
      queryParams: categoryParams(category.id, 1, this.shopType),
    });
    this.selected.emit(category.id);
  }

  /**
   * Each store type has its own categories: a category shows when one of its
   * shops is of the picked type (groceries, alcohol or pharmacies). Shops the
   * site doesn't list (a switched-off one) count for no type, and categories
   * without shop info count as groceries.
   */
  private forShopType(categories: ParentCategoryDTO[], type: ShopTypeId): ParentCategoryDTO[] {
    const fits = (category: CategoryDTO) =>
      category.shops?.length
        ? category.shops.some((id) => isShopOfType(id, type))
        : type === SHOP_TYPES[0].id;
    return categories
      .map((parent) => ({ ...parent, categories: (parent.categories ?? []).filter(fits) }))
      .filter((parent) => parent.categories.length > 0);
  }

  private reorderCategories(categories: ParentCategoryDTO[]): ParentCategoryDTO[] {
    const pinned = PINNED_CATEGORIES.map((name) =>
      categories.find((category) => category.name === name)
    ).filter((category): category is ParentCategoryDTO => !!category);
    const others = categories.filter(
      (category) => !PINNED_CATEGORIES.includes(category.name)
    );
    return [...pinned, ...others];
  }
}
