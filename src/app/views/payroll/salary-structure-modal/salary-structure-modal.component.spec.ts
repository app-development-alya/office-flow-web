import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalaryStructureModalComponent } from './salary-structure-modal.component';

describe('SalaryStructureModalComponent', () => {
  let component: SalaryStructureModalComponent;
  let fixture: ComponentFixture<SalaryStructureModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalaryStructureModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SalaryStructureModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
