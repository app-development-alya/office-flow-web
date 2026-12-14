import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ServiceIntegrationsComponent } from './service-integrations.component';

describe('ServiceIntegrationsComponent', () => {
  let component: ServiceIntegrationsComponent;
  let fixture: ComponentFixture<ServiceIntegrationsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ServiceIntegrationsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ServiceIntegrationsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
