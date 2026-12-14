import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ServicesWithoutReportsComponent } from './services-without-reports.component';

describe('ServicesWithoutReportsComponent', () => {
  let component: ServicesWithoutReportsComponent;
  let fixture: ComponentFixture<ServicesWithoutReportsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ServicesWithoutReportsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ServicesWithoutReportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
