import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GeneratePayrollRunModalComponent } from './generate-payroll-run-modal.component';

describe('GeneratePayrollRunModalComponent', () => {
  let component: GeneratePayrollRunModalComponent;
  let fixture: ComponentFixture<GeneratePayrollRunModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GeneratePayrollRunModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GeneratePayrollRunModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
