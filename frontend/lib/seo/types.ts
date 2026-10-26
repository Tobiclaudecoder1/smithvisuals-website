export type PageSeo = {
  id: number;
  route: string;
  meta_title: string | null;
  meta_description: string | null;
  og_title: string | null;
  og_description: string | null;
  og_image_url: string | null;
  canonical_url: string | null;
  no_index: boolean;
  structured_data: unknown;
  focus_keyword: string | null;
  focus_keyword_synonyms: string | null;
  robots_meta: string | null;
  schema_type: string | null;
  updated_at: string;
};
