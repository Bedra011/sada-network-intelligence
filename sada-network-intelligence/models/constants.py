import numpy as np

CAUSE_KEYS = ['congestion', 'indoor', 'device', 'plan', 'manual_review']

CAUSE_AR = [
    'ازدحام البرج',
    'ضعف التغطية داخل المبنى',
    'جهاز قديم',
    'قيود الباقة',
    'يحتاج فحصاً يدوياً',
]

ACTION_AR = [
    'إعادة توجيه الخط إلى برج أقل ازدحاماً',
    'تفعيل الاتصال عبر الواي فاي داخل المبنى',
    'إرسال تحديث إعدادات الجهاز بخطوة واحدة',
    'رفع السرعة مؤقتاً بعد سقف الباقة',
    'إحالة الحالة إلى فني الشبكة للفحص',
]

FIX_EFFECT = np.array([0.40, 0.28, 0.25, 0.30, 0.0])
FIX_COST = np.array([3, 12, 8, 10, 0])
TIERS = np.array([0, 10, 25, 50])
COMP_EFFECT = np.array([0.0, 0.06, 0.10, 0.12])
MARGIN = 0.40
UNIFORM_TIER = 2
N_CAUSES = 4
SILENT_SCORE_CUTOFF = 72
SEVERE_SCORE_CUTOFF = 48
ALERT_PERCENTILE = 12
