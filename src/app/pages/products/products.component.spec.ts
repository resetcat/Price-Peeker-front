import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppModule } from '../../app.module';
import { ProductsService } from '../../services/products.service';
import { environment } from 'src/environments/environment';

import { ProductsComponent } from './products.component';

describe('ProductsComponent', () => {
  const groupingKey = 'groupGroceries';
  let component: ProductsComponent;
  let fixture: ComponentFixture<ProductsComponent>;
  let originalGrouping: string | null;

  beforeEach(async () => {
    originalGrouping = localStorage.getItem(groupingKey);
    localStorage.removeItem(groupingKey);

    await TestBed.configureTestingModule({
      imports: [AppModule],
      providers: [provideHttpClientTesting()],
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProductsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    if (originalGrouping === null) {
      localStorage.removeItem(groupingKey);
    } else {
      localStorage.setItem(groupingKey, originalGrouping);
    }
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('starts with product grouping off for a new browser', () => {
    expect(component.groupMatchingProducts).toBeFalse();
  });

  it('restores the latest product grouping choice when the results page is recreated', () => {
    component.setProductGrouping(true);
    fixture.destroy();
    fixture = TestBed.createComponent(ProductsComponent);
    expect(fixture.componentInstance.groupMatchingProducts).toBeTrue();

    fixture.componentInstance.setProductGrouping(false);
    fixture.destroy();
    fixture = TestBed.createComponent(ProductsComponent);
    expect(fixture.componentInstance.groupMatchingProducts).toBeFalse();
  });

  it('links supported product titles and grouped offers to their individual pages', () => {
    const rimi = {
      id: 1,
      name: 'Makaroni Dobele Fusilli 500g',
      imgURL: '',
      productCode: '123456',
      originalPrice: 1.29,
      pricePerUnit: '',
    };
    const barbora = {
      ...rimi,
      id: 2,
      productCode: 'makaroni-dobele-fusilli-500-g',
    };
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(ProductsService).getProducts('fusilli', [1, 2]);
    http.expectOne((request) => request.url.endsWith('/grocery'))
      .flush([rimi, barbora]);
    fixture.detectChanges();

    const page: HTMLElement = fixture.nativeElement;
    const expected = [
      `${environment.apiUrl}/products/rimi/123456`,
      `${environment.apiUrl}/products/barbora/makaroni-dobele-fusilli-500-g`,
    ];
    expect(Array.from(page.querySelectorAll('article h3 a'), (link) => link.getAttribute('href')))
      .toEqual(expected);

    component.setProductGrouping(true);
    fixture.detectChanges();

    expect(component.matchedGroupCount).toBe(1);
    expect(Array.from(page.querySelectorAll('article li a'), (link) => link.getAttribute('href')))
      .toEqual(expected);
  });

  it('renders pagination links and keeps the sitemap index out of the category menu', () => {
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(ProductsService).getCategory(22, 2, 'Makaroni');
    http.expectOne(`${environment.apiUrl}/category?id=22&page=2`).flush([{
      id: 1,
      name: 'Makaroni Dobele Fusilli 500g',
      imgURL: '',
      originalPrice: 1.29,
      pricePerUnit: '',
      productCode: '161758',
    }]);
    component.categoryPage = 2;
    fixture.detectChanges();

    const page: HTMLElement = fixture.nativeElement;
    const pagination = page.querySelector('[aria-current="page"]')?.parentElement;
    expect(Array.from(pagination?.querySelectorAll('a') ?? [], (link) => link.getAttribute('href')))
      .toEqual(['/?category=22', '/?category=22&page=3']);
    expect(page.querySelector(`app-category-nav a[href="${environment.apiUrl}/cenas"]`)).toBeNull();
  });

  it('groups alcohol search results with the shared switch and shows each unit price', () => {
    const spiritsAndWine = { id: 10, name: 'Bacardi Carta Blanca, Rums, 37.5%, 1L', imgURL: '', originalPrice: 18.99, pricePerUnit: '18.99€/l' };
    const vynoteka = { id: 12, name: 'Bacardi Superior Blanco 1 L, 37.5%', imgURL: '', originalPrice: 18.49, pricePerUnit: '18.49€/l' };

    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(ProductsService).getProducts('bacardi', [10, 12]);
    http.expectOne(request => request.url.endsWith('/grocery')).flush([spiritsAndWine, vynoteka]);
    fixture.detectChanges();

    const page: HTMLElement = fixture.nativeElement;
    const toggle = page.querySelector<HTMLInputElement>('input[role="switch"]');
    expect(toggle).not.toBeNull();
    expect(component.matchedGroupCount).toBe(0);
    toggle?.click();
    fixture.detectChanges();

    // The cheaper offer comes first and is marked.
    expect(component.productGroups).toEqual([{ offers: [vynoteka, spiritsAndWine], kind: 'alcohol' }]);
    expect(component.isCheapestOffer(component.productGroups[0], vynoteka)).toBeTrue();
    expect(component.isCheapestOffer(component.productGroups[0], spiritsAndWine)).toBeFalse();
    const group = page.querySelector('article ul');
    expect(group?.textContent).toContain(spiritsAndWine.pricePerUnit);
    expect(group?.textContent).toContain(vynoteka.pricePerUnit);
    // Only the cheapest price gets the green pill.
    const prices = group?.querySelectorAll('.pp-price') ?? [];
    expect(prices.length).toBe(2);
    expect(prices[0].classList).toContain('pp-best-price');
    expect(prices[1].classList).not.toContain('pp-best-price');
    http.expectNone(request => request.url.endsWith('/grocery'));
  });
});
