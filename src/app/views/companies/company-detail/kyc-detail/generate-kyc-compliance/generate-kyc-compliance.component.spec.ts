import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GenerateKycComplianceComponent } from './generate-kyc-compliance.component';

describe('GenerateKycComplianceComponent', () => {
  let component: GenerateKycComplianceComponent;
  let fixture: ComponentFixture<GenerateKycComplianceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GenerateKycComplianceComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GenerateKycComplianceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
