import { Pagination } from "./company-service";

export interface User {
  id?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  companies?: string[];
  refreshToken?: string;
  accessToken?: string;
  role?: string;
  employeeId?: string;
  currentDeviceId?: string;
  deviceToken?: string;
  imageUrl?: string;
  birthday?: string;
  consultancyId?: string;
  companyName?: string;
}

export interface UserResponse {
  token?: string;
  refreshToken?: string;
  user?: UserDetails;
}

export interface UserDetails {
  firstName?: string;
  lastName?: string;
  id?: string;
  email?: string;
  phoneNumber: string;
  role?: string;
  companies?: string[];
  refreshToken?: string;
  employeeId?: string;
  imageUrl?: string;
  birthDate?: string;
  consultancyId?: string;
}

export function toUser(userResponse: UserResponse): User {
  return {
    id: userResponse.user?.id,
    firstName: userResponse.user?.firstName,
    lastName: userResponse.user?.lastName,
    email: userResponse.user?.email,
    phoneNumber: userResponse.user?.phoneNumber,
    companies: userResponse.user?.companies,
    refreshToken: userResponse.refreshToken,
    accessToken: userResponse.token,
    role: userResponse.user?.role,
    employeeId: userResponse.user?.employeeId,
    imageUrl: userResponse.user?.imageUrl,
    birthday: userResponse.user?.birthDate,
    consultancyId: userResponse.user?.consultancyId,
  };
}

export interface UsersResponse {
  data?: User[];
  pagination?: Pagination;
}
