import { ComponentFixture, TestBed } from '@angular/core/testing';

import { QuestionnaireDetailDialogComponent } from './questionnaire-detail-dialog.component';

describe('QuestionnaireDetailDialogComponent', () => {
  let component: QuestionnaireDetailDialogComponent;
  let fixture: ComponentFixture<QuestionnaireDetailDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QuestionnaireDetailDialogComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(QuestionnaireDetailDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
