import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CompanyFtaAccountComponent } from './company-fta-account.component';

describe('CompanyFtaAccountComponent', () => {
  let component: CompanyFtaAccountComponent;
  let fixture: ComponentFixture<CompanyFtaAccountComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyFtaAccountComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CompanyFtaAccountComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
