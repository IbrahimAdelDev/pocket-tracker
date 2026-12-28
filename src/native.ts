import { requireOptionalNativeModule } from 'expo';
type Native = {
  setWidget?(json: string): void; // أندرويد بس
  createBackup(name: string, text: string): Promise<{ uri: string; name: string } | null>;
  writeBackup(uri: string, text: string): Promise<void>;
  releaseBackup(uri: string): void;
};
export const Native = requireOptionalNativeModule<Native>('PocketNative');
