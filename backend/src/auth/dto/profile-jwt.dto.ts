// DTO pour la structure JWT conforme
export class ProfileJwtPayload {
  profiles: string[];
  activeProfile: string;
  '2fa': boolean;
  // ... autres champs
}