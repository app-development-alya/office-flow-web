import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ResignationRequestModalComponent } from './resignation-request-modal.component';

describe('ResignationRequestModalComponent', () => {
  let component: ResignationRequestModalComponent;
  let fixture: ComponentFixture<ResignationRequestModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResignationRequestModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ResignationRequestModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
