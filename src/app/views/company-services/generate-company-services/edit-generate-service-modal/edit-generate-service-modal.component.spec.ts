import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EditGenerateServiceModalComponent } from './edit-generate-service-modal.component';

describe('EditGenerateServiceModalComponent', () => {
  let component: EditGenerateServiceModalComponent;
  let fixture: ComponentFixture<EditGenerateServiceModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditGenerateServiceModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EditGenerateServiceModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
