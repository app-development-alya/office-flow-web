import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TallySettingsComponent } from './tally-settings.component';

describe('TallySettingsComponent', () => {
  let component: TallySettingsComponent;
  let fixture: ComponentFixture<TallySettingsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TallySettingsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TallySettingsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
