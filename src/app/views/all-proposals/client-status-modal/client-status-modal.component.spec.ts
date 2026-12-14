import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientStatusModalComponent } from './client-status-modal.component';

describe('ClientStatusModalComponent', () => {
  let component: ClientStatusModalComponent;
  let fixture: ComponentFixture<ClientStatusModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClientStatusModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ClientStatusModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
