import { Injectable } from "@angular/core";
import { ApiService } from "../../common/api.service";
import { Observable } from "rxjs";
import { environment } from "../../environments/environment";
import CryptoJS from "crypto-js";
import { User, UserResponse } from "../../model/user";
import { Router } from "@angular/router";
import { v4 as uuidv4 } from "uuid";
import { HttpEvent } from "@angular/common/http";

@Injectable({
  providedIn: "root",
})
export class AuthService {
  private userKey = "user";
  private encryptionKey = environment.encryptionKey;
  user?: User;
  constructor(private apiService: ApiService, private router: Router) {
    this.user = this.getUser();
  }

  register(
    email?: string | null,
    password?: string | null,
    firstName?: string | null,
    lastName?: string | null,
    phoneNumber?: string | null,
    otp?: string | null
  ): Observable<UserResponse> {
    return this.apiService.post<UserResponse>("auth/register", {
      email,
      password,
      firstName,
      lastName,
      phoneNumber,
      otp,
    });
  }

  verifyEmail(email: string): Observable<string> {
    return this.apiService.post<string>("auth/verify-email", {
      email,
    });
  }

  login(email: string, password: string): Observable<UserResponse> {
    return this.apiService.post<UserResponse>("auth/login", {
      email,
      password,
    });
  }

  refreshToken(refreshToken: string): Observable<{ token: string }> {
    return this.apiService.post<{ token: string }>("auth/refresh-token", {
      token: refreshToken,
    });
  }

  encryptData(data: string): string {
    return CryptoJS.AES.encrypt(data, this.encryptionKey).toString();
  }

  decryptData(encryptedData: string): string {
    const bytes = CryptoJS.AES.decrypt(encryptedData, this.encryptionKey);
    return bytes?.toString(CryptoJS.enc.Utf8);
  }

  saveUser(user: User) {
    this.clearUser();
    this.user = user;
    const encryptedUser = this.encryptData(JSON.stringify(user));
    localStorage.setItem("user", encryptedUser);
  }

  getUser(): User | undefined {
    const encryptedUser = localStorage.getItem("user");
    if (encryptedUser) {
      try {
        return JSON.parse(this.decryptData(encryptedUser)) as User;
      } catch (e) {
        return undefined;
      }
    }
    return undefined;
  }

  saveToken(token: string) {
    if (this.user) {
      this.user.accessToken = token;
      this.saveUser(this.user);
    }
  }

  clearUser() {
    localStorage.removeItem("user");
    this.user = undefined;
    sessionStorage.clear();
  }

  logOut() {
    this.apiService
      .post<string>("auth/logout", {
        userId: this.user?.id,
        deviceId: this.user?.currentDeviceId,
      })
      .subscribe({
        next: () => {
          this.clearUser();
          this.router.navigate(["login"]);
        },
        error: () => {
          this.clearUser();
          this.router.navigate(["login"]);
        },
      });
  }

  navigatetoLogout() {
    this.clearUser();
    this.router.navigate(["login"]);
  }

  getUserDetail(userId?: string | null): Observable<UserResponse> {
    let currentUserId = userId || this.user?.id;
    return this.apiService.get<UserResponse>(
      `auth/user-detail/${currentUserId}`
    );
  }

  resetPassword(
    email: string,
    password: string,
    otp: string
  ): Observable<string> {
    return this.apiService.post<string>("auth/reset-password", {
      email,
      password,
      otp,
    });
  }

  forgotPassword(email: string): Observable<string> {
    return this.apiService.post<string>("auth/forgot-password", {
      email,
    });
  }

  changePassword(
    currentPassword: string,
    newPassword: string
  ): Observable<string> {
    return this.apiService.post<string>("auth/change-password", {
      userId: this.user?.id,
      currentPassword: currentPassword,
      newPassword: newPassword,
    });
  }

  sendPushTokenToBackend(deviceToken?: string): Observable<string> | void {
    const user = this.getUser();
    if (!user) {
      return;
    }

    if (user.deviceToken == deviceToken) {
      return;
    }

    let userId = user.id;
    let deviceId = user.currentDeviceId;

    if (!deviceId) {
      deviceId = uuidv4();
      user.currentDeviceId = deviceId;
    }

    user.deviceToken = deviceToken;
    this.saveUser(user);

    const deviceType = "web";
    return this.apiService.post<string>("auth/set-device-token", {
      userId,
      deviceId,
      deviceToken,
      deviceType,
    });
  }

  uploadProfileImage(
    file?: File
  ): Observable<HttpEvent<{ publicUrl: string }>> {
    const formData = new FormData();
    formData.append("file", file ?? "");

    return this.apiService.upload<{ publicUrl: string }>(
      `auth/upload-profile-image`,
      formData
    );
  }
}
