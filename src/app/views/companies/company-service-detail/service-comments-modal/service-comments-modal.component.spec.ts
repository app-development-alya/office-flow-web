import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ServiceCommentsModalComponent } from './service-comments-modal.component';

describe('ServiceCommentsModalComponent', () => {
  let component: ServiceCommentsModalComponent;
  let fixture: ComponentFixture<ServiceCommentsModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ServiceCommentsModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ServiceCommentsModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
