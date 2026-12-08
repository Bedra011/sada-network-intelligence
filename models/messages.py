from .constants import ACTION_AR, CAUSE_AR, TIERS


def ltr(text: str) -> str:
    return f'\u2066{text}\u2069'


def customer_texts(a, i: int, area_names: list[str]) -> dict:
    c = int(a.cause[i])
    tier = int(TIERS[a.tier_idx[i]])
    credit = f' وأضفنا لك {tier} ريال رصيداً هدية اعتذاراً عن أي إزعاج.' if a.treat[i] and tier > 0 else ''
    district = area_names[int(a.area[i])]
    messages = [
        f'مرحباً، لاحظنا أن جودة اتصالك في {district} تأثرت في أوقات الذروة خلال الأيام الماضية، وقد نقلنا خطك إلى برج أقل ازدحاماً.',
        'مرحباً، لاحظنا ضعف الإشارة داخل مبناك، وفعّلنا لك الاتصال عبر الواي فاي ليكون اتصالك أوضح.',
        'مرحباً، لاحظنا أن إعدادات جهازك تحدّ من جودة الاتصال، وأرسلنا لك تحديثاً مقترحاً بخطوة واحدة.',
        'مرحباً، لاحظنا أن سرعتك تنخفض بعد استهلاك باقتك، ورفعنا سرعتك مؤقتاً مجاناً.',
        'مرحباً، لاحظنا تأثراً في جودة اتصالك، وفريقنا الفني يتابع حالتك الآن.',
    ]
    reasons = [
        f'انقطاع المكالمات {a.drop[i]:.1f}% والأعطال تتركز في أوقات الذروة ({a.peak_ratio[i] * 100:.0f}%) والبرج محمّل',
        f'إشارة ضعيفة ({ltr(f'{a.rsrp[i]:.0f} dBm')}) ثابتة طوال اليوم، والمشكلة داخل المبنى',
        f'جهاز عمره {a.device_age[i]:.1f} سنوات، وفشل البيانات {a.fail[i]:.1f}% بدون ارتباط بالبرج',
        f'السرعة {ltr(f'{a.thr[i]:.1f} Mbps')} بسبب تجاوز سقف الباقة',
        'المؤشرات لا تطابق بصمة واضحة، ويلزم فحص يدوي',
    ]
    note = (f'خط {ltr(f'C-{1000 + int(a.customer_id[i])}')}: {CAUSE_AR[c]}. '
            f'الأعراض: انقطاع {a.drop[i]:.1f}%، فشل بيانات {a.fail[i]:.1f}%، سرعة {ltr(f'{a.thr[i]:.1f} Mbps')}. '
            f'الإجراء: {ACTION_AR[c]}. الأولوية {ltr(f'{a.prio[i]:.0f}/100')}.')
    return {'message': messages[c] + credit, 'technician_note': note, 'reason': reasons[c]}
