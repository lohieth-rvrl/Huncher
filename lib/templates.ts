export const LANGUAGES = ['English', 'Hindi', 'Telugu', 'Tamil'] as const;
export type Language = (typeof LANGUAGES)[number];
export type Draft = { title: string; description: string; tags: string };

const words: Record<Language, [string, string, string]> = {
  English: ['Ringtone', 'Use it as your ringtone or alarm.', 'Like and subscribe for more.'],
  Hindi: ['रिंगटोन', 'इसे अपनी रिंगटोन या अलार्म बनाएं।', 'और वीडियो के लिए लाइक और सब्सक्राइब करें।'],
  Telugu: ['రింగ్‌టోన్', 'దీన్ని మీ రింగ్‌టోన్ లేదా అలారంగా వాడండి.', 'మరిన్నింటి కోసం లైక్, సబ్‌స్క్రైబ్ చేయండి.'],
  Tamil: ['ரிங்டோன்', 'இதை உங்கள் ரிங்டோன் அல்லது அலாரமாக பயன்படுத்துங்கள்.', 'மேலும் பார்க்க லைக் செய்து சப்ஸ்கிரைப் செய்யுங்கள்.'],
};

export function templateDraft(name: string, channel: string, language: Language, notes = ''): Draft {
  const [ringtone, use, like] = words[language];
  return {
    title: [`${name} ${ringtone}`, channel].filter(Boolean).join(' | ').slice(0, 100),
    description: [`${name} ${ringtone}`, notes, `${use}\n${like}`, channel].filter(Boolean).join('\n\n'),
    tags: [name, `${name} ringtone`, 'ringtone', 'bgm', channel].filter(Boolean).join(', '),
  };
}
