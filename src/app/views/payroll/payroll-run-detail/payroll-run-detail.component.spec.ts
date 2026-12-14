import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PayrollRunDetailComponent } from './payroll-run-detail.component';

describe('PayrollRunDetailComponent', () => {
  let component: PayrollRunDetailComponent;
  let fixture: ComponentFixture<PayrollRunDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PayrollRunDetailComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PayrollRunDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
