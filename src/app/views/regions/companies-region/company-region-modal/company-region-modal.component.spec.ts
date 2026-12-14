import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CompanyRegionModalComponent } from './company-region-modal.component';

describe('CompanyRegionModalComponent', () => {
  let component: CompanyRegionModalComponent;
  let fixture: ComponentFixture<CompanyRegionModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyRegionModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CompanyRegionModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
