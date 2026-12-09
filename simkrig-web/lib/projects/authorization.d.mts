export type ProjectAccessProfile = {
  role: string | null;
  is_active: boolean;
} | null;

export function canReadAssetTypes(profile: ProjectAccessProfile): boolean;
export function canCreateProjects(profile: ProjectAccessProfile): boolean;
