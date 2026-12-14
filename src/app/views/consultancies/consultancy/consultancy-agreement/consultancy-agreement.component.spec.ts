import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConsultancyAgreementComponent } from './consultancy-agreement.component';

describe('ConsultancyAgreementComponent', () => {
  let component: ConsultancyAgreementComponent;
  let fixture: ComponentFixture<ConsultancyAgreementComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConsultancyAgreementComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ConsultancyAgreementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
