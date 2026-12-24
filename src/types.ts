export interface ChapterMeta {
  id: number;
  roman: string;
  title: string;
  subtitle: string;
  rangeStart: number;
  rangeEnd: number;
  whisper: string;
  accentTone: string;
}

export interface LoveReason {
  id: number; // 1..1000
  chapterId: number;
  text: string;
  chapterTitle: string;
  chapterRoman: string;
  chapterWhisper: string;
}

export interface KeepsakeSettings {
  recipientName: string;
  senderName: string;
  startDate: string; // YYYY-MM-DD in local time
  dedication: string;
  theme: 'midnight' | 'parchment';
  waxSealEnabled: boolean;
}

export interface EncryptedVaultFile {
  version: number;
  kdf: string;
  iterations: number;
  hint: string;
  salt: string;
  iv: string;
  data: string;
}

export interface DecryptedVault {
  config: {
    recipientName: string;
    senderName: string;
    startDate: string;
    dedication: string;
    defaultTheme: 'midnight' | 'parchment';
    waxSealEnabled: boolean;
  };
  chapters: ChapterMeta[];
  reasons: LoveReason[];
}
