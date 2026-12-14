import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientIntimationModalComponent } from './client-intimation-modal.component';

describe('ClientIntimationModalComponent', () => {
  let component: ClientIntimationModalComponent;
  let fixture: ComponentFixture<ClientIntimationModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClientIntimationModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ClientIntimationModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
