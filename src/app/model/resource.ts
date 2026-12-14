export interface Resource {
  id?: number;
  description?: string;
  categoryId?: string | number;
  subCategoryId?: string | number;
  file?: File | undefined;
  publicUrl?: string;
  extension?: string;
}

export interface ResourceCategory {
  id?: number;
  name?: string;
  description?: string;
  subCategories?: ResourceSubCategory[];
}

export interface ResourceSubCategory {
  id?: number;
  categoryId?: number;
  name?: string;
  description?: string;
}

export interface ResourceResponse {
  subCategoryId: number;
  subcategoryName: string;
  resources: Resource[];
}
