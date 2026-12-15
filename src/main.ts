/// <reference types="@angular/localize" />

import { environment } from "./app/environments/environment";

/**
 * Each installation's settings (API address, Firebase project) come from
 * assets/config.json, so one build serves every firm. The repo's copy is empty
 * ({}), so the values built in from environments/environment*.ts are used.
 *
 * It is read before the rest of the app is loaded, because some files read
 * these settings once, as soon as they load.
 */
async function loadInstallationConfig(): Promise<void> {
  try {
    const response = await fetch("assets/config.json", { cache: "no-store" });
    if (!response.ok) return;
    const config = await response.json();
    if (config.apiUrl) environment.apiUrl = config.apiUrl;
    if (config.encryptionKey) environment.encryptionKey = config.encryptionKey;
    if (config.firebaseConfig) {
      Object.assign(environment.firebaseConfig, config.firebaseConfig);
    }
  } catch {
    // No config file (or not JSON): keep the built-in values
  }
}

loadInstallationConfig()
  .then(async () => {
    const [{ bootstrapApplication }, { AppComponent }, { appConfig }] =
      await Promise.all([
        import("@angular/platform-browser"),
        import("./app/app.component"),
        import("./app/app.config"),
      ]);
    return bootstrapApplication(AppComponent, appConfig);
  })
  .catch((err) => console.error(err));
