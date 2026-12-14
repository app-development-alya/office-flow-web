export interface SearchItem {
  title: string;
  description?: string;
  route: string; // Route to navigate when selected
  keywords?: string[]; // Optional keywords for better matching
}
