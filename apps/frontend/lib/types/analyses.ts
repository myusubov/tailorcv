export type AnalysisListItem = {
  id: string;
  name: string;
  description: string | null;
  htmlUrl: string;
  language: string | null;
  primaryTechnologies: string[];
  /** Holds only technologies that are not also primary. */
  relatedTechnologies: string[];
  analyzedAt: string;
};

export type ListAnalysesOutput = AnalysisListItem[];
