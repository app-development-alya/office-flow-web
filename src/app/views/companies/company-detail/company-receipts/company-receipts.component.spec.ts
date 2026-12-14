import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CompanyReceiptsComponent } from './company-receipts.component';

describe('CompanyReceiptsComponent', () => {
  let component: CompanyReceiptsComponent;
  let fixture: ComponentFixture<CompanyReceiptsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyReceiptsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CompanyReceiptsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
