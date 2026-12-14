import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TallyClientsComponent } from './tally-clients.component';

describe('TallyClientsComponent', () => {
  let component: TallyClientsComponent;
  let fixture: ComponentFixture<TallyClientsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TallyClientsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TallyClientsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
