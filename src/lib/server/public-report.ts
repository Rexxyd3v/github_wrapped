import 'server-only';
import { storageConfigured } from './database';
import { reportsRepository } from './repository';
import { uuidSchema } from '../validation';
export async function getPublicReport(shareId: string) {
  if (!uuidSchema.safeParse(shareId).success || !storageConfigured()) return null;
  return reportsRepository().getPublic(shareId);
}
