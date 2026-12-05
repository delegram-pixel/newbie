type Copy = { html?: string; text?: string };

export type ReferenceBlock = {
  type: string;
  heading?: Copy | null;
  description?: Copy | null;
  [key: string]: unknown;
};

export type ReferencePageModel = {
  blueprint: string;
  blocks: ReferenceBlock[];
  heroSurface?: "cream" | "lavender" | "photo";
  [key: string]: unknown;
};

export type SitePage = {
  state: {
    pagemeta: { title: string; description?: string; noindex?: boolean };
    model: ReferencePageModel;
  };
};
