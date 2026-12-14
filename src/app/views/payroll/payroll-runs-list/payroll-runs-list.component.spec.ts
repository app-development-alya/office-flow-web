import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PayrollRunsListComponent } from './payroll-runs-list.component';

describe('PayrollRunsListComponent', () => {
  let component: PayrollRunsListComponent;
  let fixture: ComponentFixture<PayrollRunsListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PayrollRunsListComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PayrollRunsListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
