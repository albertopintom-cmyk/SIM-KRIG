export function canReadAssetTypes(profile) {
  return (
    profile !== null &&
    profile.is_active &&
    (profile.role === "admin" ||
      profile.role === "leader" ||
      profile.role === "user")
  );
}

export function canCreateProjects(profile) {
  return (
    profile !== null &&
    profile.is_active &&
    (profile.role === "admin" || profile.role === "leader")
  );
}
