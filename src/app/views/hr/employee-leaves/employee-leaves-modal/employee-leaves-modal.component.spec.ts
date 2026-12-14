import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeLeavesModalComponent } from './employee-leaves-modal.component';

describe('EmployeeLeavesModalComponent', () => {
  let component: EmployeeLeavesModalComponent;
  let fixture: ComponentFixture<EmployeeLeavesModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeLeavesModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeeLeavesModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
