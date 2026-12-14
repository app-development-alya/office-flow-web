import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AvailabilityEditModalComponent } from './availability-edit-modal.component';

describe('AvailabilityEditModalComponent', () => {
  let component: AvailabilityEditModalComponent;
  let fixture: ComponentFixture<AvailabilityEditModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AvailabilityEditModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AvailabilityEditModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
