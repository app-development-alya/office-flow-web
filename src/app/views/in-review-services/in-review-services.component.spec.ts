import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InReviewServicesComponent } from './in-review-services.component';

describe('InReviewServicesComponent', () => {
  let component: InReviewServicesComponent;
  let fixture: ComponentFixture<InReviewServicesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InReviewServicesComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InReviewServicesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
