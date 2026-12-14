import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GenerateCompanyServicesComponent } from './generate-company-services.component';

describe('GenerateCompanyServicesComponent', () => {
  let component: GenerateCompanyServicesComponent;
  let fixture: ComponentFixture<GenerateCompanyServicesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GenerateCompanyServicesComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GenerateCompanyServicesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
