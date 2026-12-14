import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ServiceActivityLogModalComponent } from './service-activity-log-modal.component';

describe('ServiceActivityLogModalComponent', () => {
  let component: ServiceActivityLogModalComponent;
  let fixture: ComponentFixture<ServiceActivityLogModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ServiceActivityLogModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ServiceActivityLogModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
