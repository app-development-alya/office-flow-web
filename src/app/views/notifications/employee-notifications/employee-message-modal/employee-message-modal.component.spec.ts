import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeMessageModalComponent } from './employee-message-modal.component';

describe('EmployeeMessageModalComponent', () => {
  let component: EmployeeMessageModalComponent;
  let fixture: ComponentFixture<EmployeeMessageModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeMessageModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeeMessageModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
