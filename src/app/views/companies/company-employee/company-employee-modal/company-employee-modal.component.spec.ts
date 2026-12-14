import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CompanyEmployeeModalComponent } from './company-employee-modal.component';

describe('CompanyEmployeeModalComponent', () => {
  let component: CompanyEmployeeModalComponent;
  let fixture: ComponentFixture<CompanyEmployeeModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyEmployeeModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CompanyEmployeeModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
