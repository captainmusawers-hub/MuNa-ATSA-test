import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Language = 'en' | 'fa';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, defaultValue?: string) => string;
  isRtl: boolean;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    app_title: 'ATSA PREP',
    engine_status: 'Engine Status',
    adaptive_ai: 'Adaptive AI',
    mental_fatigue: 'Mental Fatigue',
    online: 'Online',
    active: 'Active',
    standby: 'Standby',
    training_load: 'Training Load',
    dashboard: 'Dashboard',
    sim_hub: 'SIM HUB',
    analytics: 'Analytics',
    full_sim_test: 'Full Sim Test',
    start_sim: 'Start Sim',
    difference_calculation: 'Difference Calculation',
    variable_assignments: 'Variable Assignments',
    spatial_relationship: 'Spatial Relationship',
    atc_collision_sim: 'ATC Collision Sim',
    logical_reasoning: 'Logical Reasoning',
    personality_inventory: 'Personality Inventory',
    reading_comprehension: 'Reading Comprehension',
    academy_locked: 'Academy Locked',
    select_tier: 'Select Difficulty Tier for Simulation',
    tier_1: 'Tier 1 (Normal)',
    tier_2: 'Tier 2 (Hard)',
    tier_3: 'Tier 3 (Chaos)',
    start_module: 'Start Module',
    qualified_bands: 'Scoring Bands: Not Referred | Qualified | Well-Qualified | Best Qualified',
    true_button: 'TRUE',
    false_button: 'FALSE',
    dir_front: 'Front',
    dir_behind: 'Behind',
    dir_left: 'Left',
    dir_right: 'Right',
    previous_digit_label: 'LAST DIGIT',
    current_digit_label: 'NEW DIGIT',
    legend_eye: 'If you see an EYE: Absolute (Up=Front, Left=Left)',
    legend_no_eye: 'If NO EYE: Relative to Plane (Imagine you are flying it)',
    dont_subtract: "Don't subtract. Find the gap.",
    math_academy: "Math Foundation Academy",
    differences_lesson: "Use a 'Number Step' method. Count the jumps between the two numbers.",
    rounding_lesson: "ATSA math demands speed. Do not calculate exact sums for large numbers. Round to the nearest 10. You will often find the correct answer range immediately.",
    rounding_example: "To solve $A + $B quickly: Think $C + $D = $E.",
    logic_shifts: "Five controllers ($A, $B, $C, $D, $E) are scheduled for shifts.",
    logic_rule1: "$A must work before $B.",
    logic_rule2: "$C must work immediately after $E.",
    logic_rule3: "$D cannot work first or last.",
    logic_question: "If $E works second, who must work first?",
    guided_correction: "Let's look at the steps:",
    correct: "Correct!",
    wrong: "Wrong",
    // Feedback
    coach_improving: "Your math speed is improving! You are now 2 seconds faster at differences than you were yesterday.",
  },
  fa: {
    app_title: 'آمادگی ATSA',
    engine_status: 'وضعیت موتور',
    adaptive_ai: 'هوش مصنوعی تطبیقی',
    mental_fatigue: 'خستگی ذهنی',
    online: 'آنلاین',
    active: 'فعال',
    standby: 'آماده‌به‌کار',
    training_load: 'بار تمرینی',
    dashboard: 'داشبورد',
    sim_hub: 'مرکز شبیه‌سازی',
    analytics: 'تحلیل‌ها',
    full_sim_test: 'آزمون شبیه‌ساز کامل',
    start_sim: 'شروع شبیه‌ساز',
    difference_calculation: 'محاسبه تفاوت‌ها',
    variable_assignments: 'تخصیص متغیرها',
    spatial_relationship: 'رابطه فضایی',
    atc_collision_sim: 'شبیه‌ساز برخورد',
    logical_reasoning: 'استدلال منطقی',
    personality_inventory: 'پروفایل شخصیتی',
    reading_comprehension: 'درک مطلب',
    academy_locked: 'آکادمی قفل است',
    select_tier: 'سطح دشواری را انتخاب کنید',
    tier_1: 'سطح ۱ (عادی)',
    tier_2: 'سطح ۲ (سخت)',
    tier_3: 'سطح ۳ (آشوب)',
    start_module: 'شروع این بخش',
    qualified_bands: 'رتبه‌بندی: عدم ارجاع | واجد شرایط | شرایط خوب | بهترین شرایط',
    true_button: 'درست',
    false_button: 'غلط',
    dir_front: 'جلو',
    dir_behind: 'عقب',
    dir_left: 'چپ',
    dir_right: 'راست',
    previous_digit_label: 'عدد قبلی',
    current_digit_label: 'عدد جدید',
    legend_eye: 'اگر چشم دیدید: مطلق است (بالا = جلو ، چپ = چپ)',
    legend_no_eye: 'اگر چشم ندیدید: نسبی است (تصور کنید داخل هواپیما نشسته‌اید)',
    dont_subtract: "منها نکنید، فاصله را پیدا کنید.",
    math_academy: "آکادمی پایه ریاضی",
    differences_lesson: "مفهوم 'تفاضل/اختلاف' فاصله بین دو عدد است که همیشه مثبت است.",
    rounding_lesson: "ریاضی در این آزمون نیاز به سرعت دارد. برای اعداد بزرگ مجموع دقیق محاسبه نکنید. به نزدیکترین دهگان گرد کنید. اغلب می‌توانید محدوده جواب صحیح را فورا پیدا کنید.",
    rounding_example: "برای حل سریع $A + $B: فکر کنید $C + $D = $E.",
    logic_shifts: "پنج کنترلر ($A, $B, $C, $D, $E) برای شیفت کاری برنامه‌ریزی شده‌اند.",
    logic_rule1: "$A باید قبل از $B کار کند.",
    logic_rule2: "$C باید بلافاصله بعد از $E کار کند.",
    logic_rule3: "$D نمی‌تواند نفر اول یا آخر باشد.",
    logic_question: "اگر $E دوم کار کند، چه کسی باید نفر اول کار کند؟",
    guided_correction: "بیایید مراحل را بررسی کنیم:",
    correct: "صحیح!",
    wrong: "اشتباه",
    // Feedback
    coach_improving: "سرعت ریاضی شما در حال بهبود است! الان ۲ ثانیه سریعتر از دیروز در تفاوت‌ها هستید.",
  }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguage] = useState<Language>('en');

  useEffect(() => {
    document.dir = language === 'fa' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  const t = (key: string, defaultValue?: string) => {
    return translations[language][key] || defaultValue || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, isRtl: language === 'fa' }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
