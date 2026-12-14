import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExternalUserModalComponent } from './external-user-modal.component';

describe('ExternalUserModalComponent', () => {
  let component: ExternalUserModalComponent;
  let fixture: ComponentFixture<ExternalUserModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExternalUserModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ExternalUserModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
