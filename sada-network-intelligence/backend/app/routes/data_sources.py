from fastapi import APIRouter

from .. import config, state

router = APIRouter(prefix='/api/data-sources', tags=['data-sources'])

RESEARCH = {
    'id': 'research-yasmeen',
    'name': 'دراسة توزيع الأبراج في حي الياسمين (2022)',
    'kind': 'reference',
    'status': 'Reference only',
    'records': None,
    'description': 'مرجع علمي بمؤشرات مجمّعة: 63 برجاً، مساحة 15.51 كم²، نسبة الجار الأقرب 0.629. لا يحتوي على طبقة GIS أو إحداثيات يمكن استخدامها.',
    'verification': 'Published study',
    'updatedAt': None,
    'path': 'docs/research-reference.md',
}


@router.get('')
def sources():
    ctx = state.context()
    sites = ctx.sites
    unverified = int((sites['ownership_status'] == 'Unverified').sum())
    return [
        {
            'id': 'infrastructure-osm',
            'name': 'مواقع أبراج الرياض (OpenStreetMap)',
            'kind': 'real',
            'status': 'Connected',
            'records': int(len(sites)),
            'description': f'إحداثيات حقيقية لـ {int((sites["structure"] == "Tower").sum())} برجاً و{int((sites["structure"] == "Mast").sum())} صارياً. الملكية غير موثّقة في {unverified} سجلاً، ولا يُنسب أي موقع إلى مشغّل بدون دليل.',
            'verification': 'Pending Verification',
            'updatedAt': ctx.infrastructure_updated_at,
            'path': str(config.INFRASTRUCTURE_PATH.relative_to(config.ROOT)) if config.INFRASTRUCTURE_PATH.is_relative_to(config.ROOT) else str(config.INFRASTRUCTURE_PATH),
            'license': 'بيانات OpenStreetMap تخضع لرخصة ODbL ويلزم ذكر المصدر',
        },
        {
            'id': f'network-{ctx.source}',
            'name': 'قياسات الشبكة والعملاء (محاكاة)' if ctx.source == 'demo' else 'قياسات الشبكة والعملاء',
            'kind': 'simulated' if ctx.source == 'demo' else 'real',
            'status': 'Connected',
            'records': ctx.analysis.n,
            'description': (
                'عملاء وقياسات اصطناعية مولّدة فوق إحداثيات الأبراج الحقيقية. المواقع حقيقية، أما الحمل والأداء والشكاوى فمحاكاة بالكامل.'
                if ctx.source == 'demo' else 'قياسات مستوردة من بيانات المشغّل.'
            ),
            'verification': 'Simulated' if ctx.source == 'demo' else 'Pending Verification',
            'updatedAt': ctx.generated_at or None,
            'path': f'data/{ctx.source}',
        },
        RESEARCH,
    ]
