export type CategoryId =
  | "product"
  | "sales"
  | "review"
  | "team"
  | "personal"
  | "marketing";

export interface Scene {
  id: string;
  name: string;
  category: CategoryId;
  icon: string;
  description: string;
}

export interface Category {
  id: CategoryId;
  name: string;
  icon: string;
  description: string;
  scenes: Scene[];
}
