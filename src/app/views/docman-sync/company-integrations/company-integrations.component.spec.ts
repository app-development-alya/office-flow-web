import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CompanyIntegrationsComponent } from './company-integrations.component';

describe('CompanyIntegrationsComponent', () => {
  let component: CompanyIntegrationsComponent;
  let fixture: ComponentFixture<CompanyIntegrationsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyIntegrationsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CompanyIntegrationsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
