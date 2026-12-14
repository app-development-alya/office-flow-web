import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UserIntegrationsComponent } from './user-integrations.component';

describe('UserIntegrationsComponent', () => {
  let component: UserIntegrationsComponent;
  let fixture: ComponentFixture<UserIntegrationsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserIntegrationsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(UserIntegrationsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
