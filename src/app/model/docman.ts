import { Pagination } from "./company-service";
import { Service } from "./service";
import { ServiceDocument } from "./service-document";

export interface DocmanCompany {
  id: number;
  name: string;
  clients: DocmanClient[];
  folder_groups: DocmanFolderGroup[];
  external_company_uuid: string;
}
export interface DocmanClient {
  id: number;
  username: string;
  email: string
  first_name: string;
  last_name: string;
}

export interface DocmanBluePrint {
  id: number;
  name: string;
  categories: DocmanBluePrintCategories[];
}

export interface DocmanBluePrintCategories {
  id: number;
  name: string;
  parent: number | null;
  parent_name: string | null;
  display_order: number;
}

export interface DocmanFolderGroup {
  custom_categories: DocmanBluePrintCategories[];
  id?: number;
  company?: DocmanCompany;
  name: string;
  type?: string;
  start_date?: string;
  end_date?: string;
  uses_blueprint?: boolean;
  blueprint?: DocmanBluePrint;
  folders?: DocmanFolder[];
  external_project_uuid?: string,
}

export default interface DocmanFolder {
  id?: number;
  owner?: owner;
  name: string;
  status?: string;
  cached_file_count?: number;
  cached_total_size?: number;
  category?: number;
  category_name?: string;
  display_order: number;
  is_custom: boolean;
  files?: DocmanFile[];
  subfolders?: DocmanFolder[];
}
interface owner {
  date_joined: string;
  email: string;
  first_name: string;
  id: number;
  is_active: boolean;
  user_name: string;
  last_name: string;
  role: string;
  groups: string[];
}

export interface DocmanFile {
  id: number;
  name: string;
  external_file_uuid?: string;
  original_filename: string;
  file_size: number;
  file_type: string;
  owner: owner;
  created_at: string;
  storage_provider: string;
}

export interface CategoryNode {
  id: number;
  name: string;
  parent: number | null;
  children: CategoryNode[];
}
export interface ExplorerNode {
  id?: number;
  name: string;
  type: 'folder' | 'file';
  children?: ExplorerNode[];
  serviceDocument?: ServiceDocument; //for docman file
  expanded?: boolean;
  hasChildren?: boolean;
  parent?: ExplorerNode;
}

export interface DocmanUser {
  id?: number;
  user_id?: number;
  username?: string;
  email?: string;
  external_user_uuid?: string;
  magic_link?: string;
  expires_at?: string;
  first_name?: string;
  last_name?: string;
  role?: string;
}

export interface MagicLink {
  created: boolean;
  email: string;
  expires_at: string; 
  external_user_uuid: string;
  magic_link: string; 
  user_id: number;
  username: string;
}

export interface ServiceResponse {
  data: Service[];
  pagination: Pagination;
  syncing?: boolean;
}