const T = {
  en: {
    title: 'Kali Root (@badro108) — Offensive Security Researcher',
    'hero.kicker': '// offensive security · red team · research',
    'hero.h1': 'BREAK IT.\nPROVE IT.\nFIX IT.',
    'hero.lead': 'I find what attackers can actually exploit — then show exactly how to close it.',
    'hero.cta1': 'Methodology',
    'hero.cta2': 'Get in touch',
    'hero.scroll': 'SCROLL ↓',
    'hero.term': 'press ` to open the terminal · it hides a CTF',
    'about.kicker': '01 / whoami',
    'about.h2': 'Pentester & cybersecurity researcher.',
    'about.p': 'I test web apps, APIs, networks and infrastructure the way real adversaries do — chaining small weaknesses into real impact.',
    'stat.level': 'HTB level',
    'stat.xp': 'XP on Hack The Box',
    'stat.rank': 'HTB rank',
    'about.loc': 'Based in Algeria',
    'skills.kicker': '02 / arsenal',
    'skills.h2': 'The toolkit.',
    'method.kicker': '03 / methodology',
    'method.h2': 'How I work.',
    'm1.t': 'Recon', 'm1.p': 'Map the whole attack surface: assets, services, paths.',
    'm2.t': 'Exploit', 'm2.p': 'Validate what is truly exploitable instead of trusting a scanner checklist.',
    'm3.t': 'Prove', 'm3.p': 'Demonstrate impact with clear, reproducible evidence.',
    'm4.t': 'Remediate', 'm4.p': 'Explain what to fix first, and how.',
    'contact.kicker': '04 / contact',
    'contact.h2': 'Need something tested?',
    'contact.p': 'Scoped, authorised engagements only. Reach me through the links below.',
    'footer': '© 2026 Kali Root (@badro108) — all systems tested with permission.',
    'hud.total': 'ATTACK SURFACE', 'hud.patched': 'PATCHED', 'hud.vuln': 'EXPLOITABLE',
    'hud.tip': 'Click the red nodes to validate & patch.',
    'term.open': 'Open terminal',
    'lang.btn': 'عربي',
  },
  ar: {
    title: 'كالي روت (@badro108) — باحث أمن هجومي',
    'hero.kicker': '// أمن هجومي · الفريق الأحمر · أبحاث',
    'hero.h1': 'اكسره.\nأثبته.\nأصلحه.',
    'hero.lead': 'أجد ما يمكن للمهاجمين استغلاله فعلاً، ثم أوضح كيف يُغلق.',
    'hero.cta1': 'المنهجية',
    'hero.cta2': 'تواصل معي',
    'hero.scroll': 'مرّر للأسفل ↓',
    'hero.term': 'اضغط ` لفتح الطرفية · فيها تحدي CTF مخفي',
    'about.kicker': '01 / من أنا',
    'about.h2': 'مختبر اختراق وباحث أمن سيبراني.',
    'about.p': 'أختبر تطبيقات الويب والواجهات البرمجية والشبكات والبنى التحتية كما يفعل المهاجمون الحقيقيون، فأربط الثغرات الصغيرة لتصبح أثراً حقيقياً.',
    'stat.level': 'مستوى HTB',
    'stat.xp': 'نقاط الخبرة في HTB',
    'stat.rank': 'رتبة HTB',
    'about.loc': 'من الجزائر',
    'skills.kicker': '02 / الترسانة',
    'skills.h2': 'الأدوات والمهارات.',
    'method.kicker': '03 / المنهجية',
    'method.h2': 'كيف أعمل.',
    'm1.t': 'الاستطلاع', 'm1.p': 'رسم سطح الهجوم كاملاً: الأصول والخدمات والمسارات.',
    'm2.t': 'الاستغلال', 'm2.p': 'التحقق مما يمكن استغلاله فعلاً بدل الاكتفاء بقوائم الفحص الآلي.',
    'm3.t': 'الإثبات', 'm3.p': 'إثبات الأثر بدليل واضح يمكن إعادة إنتاجه.',
    'm4.t': 'المعالجة', 'm4.p': 'توضيح ما يجب إصلاحه أولاً وكيف.',
    'contact.kicker': '04 / التواصل',
    'contact.h2': 'تحتاج إلى اختبار شيء ما؟',
    'contact.p': 'اختبارات مصرّح بها ومحددة النطاق فقط. تواصل معي عبر الروابط أدناه.',
    'footer': '© 2026 كالي روت (@badro108) — كل الأنظمة تُختبر بإذن.',
    'hud.total': 'سطح الهجوم', 'hud.patched': 'تم إصلاحه', 'hud.vuln': 'قابل للاستغلال',
    'hud.tip': 'اضغط على العقد الحمراء للتحقق منها وإصلاحها.',
    'term.open': 'افتح الطرفية',
    'lang.btn': 'English',
  },
};

let cur = 'en';
export const getLang = () => cur;

export function setLang(l) {
  if (!T[l]) return false;
  cur = l;
  const d = T[l];
  const root = document.documentElement;
  root.lang = l;
  root.dir = l === 'ar' ? 'rtl' : 'ltr';
  document.title = d.title;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const v = d[el.dataset.i18n];
    if (v === undefined) return;
    el.textContent = v;
    if (el.dataset.text !== undefined) el.setAttribute('data-text', v);
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const v = d[el.dataset.i18nTitle];
    if (v !== undefined) el.setAttribute('title', v), el.setAttribute('aria-label', v);
  });
  return true;
}

export function initI18n() {
  const pref = (navigator.language || 'en').toLowerCase().startsWith('ar') ? 'ar' : 'en';
  setLang(pref);
  const btn = document.getElementById('lang');
  btn.addEventListener('click', () => setLang(cur === 'en' ? 'ar' : 'en'));
}
