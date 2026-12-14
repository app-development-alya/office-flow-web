import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LeadDiscoveryComponent } from './lead-discovery.component';

describe('LeadDiscoveryComponent', () => {
  let component: LeadDiscoveryComponent;
  let fixture: ComponentFixture<LeadDiscoveryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LeadDiscoveryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LeadDiscoveryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
