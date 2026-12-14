import { AbstractControl, ValidationErrors, ValidatorFn } from "@angular/forms";

export function timeSpentValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const timeSpentPattern = /^(\d+h)?(\d+m)?$/; // Accepts patterns like "1h", "30m", "1h30m"
    const isValid = timeSpentPattern.test(control.value);
    return isValid ? null : { invalidTimeSpent: true };
  };
}

export function dateRangeValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const startDate = control.get("fromDate")?.value;
    const endDate = control.get("toDate")?.value;

    if (startDate && endDate && startDate > endDate) {
      return { dateRange: true };
    }

    return null;
  };
}
