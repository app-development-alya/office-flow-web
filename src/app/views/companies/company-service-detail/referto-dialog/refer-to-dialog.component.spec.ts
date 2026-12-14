import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ReferToDialogComponent } from "./refer-to-dialog.component";
describe("ReferToDialogComponent", () => {
  let component: ReferToDialogComponent;
  let fixture: ComponentFixture<ReferToDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReferToDialogComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ReferToDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
