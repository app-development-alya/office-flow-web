import { FormControl } from "@angular/forms";

export function validateEmails(control: FormControl) {
  const emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
  const emailList = control.value
    .split(",")
    .map((email: string) => email.trim());

  if (!emailList.every((email: string) => emailRegex.test(email))) {
    return { invalidEmails: true };
  }

  return null;
}
