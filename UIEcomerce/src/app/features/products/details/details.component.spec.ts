import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ProductsService } from '@api/products.service';
import { DetailsComponent } from './details.component';

describe('DetailsComponent', () => {
  const lot = { stock: 3, SalePrice: 100, State: 1 } as any;
  const product = { Id: 'p1', Name: 'Mouse', Description: 'd', ImageUrl: '', lots: [lot], SubCategory: { Name: 'Perif' } } as any;

  function create(id: string) {
    TestBed.configureTestingModule({ imports: [DetailsComponent], providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['success', 'info', 'warning']) }] });
    TestBed.inject(ProductsService).products.set([product]);
    const fixture = TestBed.createComponent(DetailsComponent);
    fixture.componentRef.setInput('id', id);
    fixture.detectChanges();
    return fixture;
  }

  it('muestra el producto pedido por id', () => {
    const el: HTMLElement = create('p1').nativeElement;
    expect(el.querySelector('h1')?.textContent).toContain('Mouse');
  });
  it('avisa si el producto no existe', () => {
    const el: HTMLElement = create('nope').nativeElement;
    expect(el.textContent).toContain('No encontramos ese producto');
  });
});
