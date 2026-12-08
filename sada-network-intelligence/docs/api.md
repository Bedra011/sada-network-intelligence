# مرجع الـ API

الأساس: `http://localhost:8000`، والتوثيق التفاعلي على `/docs`.

| المسار | الوصف |
|---|---|
| `GET /api/health` | حالة الخادم ومصدر البيانات |
| `GET /api/meta` | الأسباب، فئات التعويض، حد الخصوصية، أوقات التحديث |
| `GET /api/dashboard/summary` | مؤشرات اللوحة: المواقع الحقيقية، الخلايا المرصودة والمخفية، مؤشر الجودة |
| `GET /api/kpis` | مؤشرات المحاكاة الإجمالية |
| `GET /api/insights` | أبرز ما اكتُشف بنص عربي |
| `GET /api/dashboard/hourly` | تجربة الصامتين على مدار 24 ساعة |
| `GET /api/dashboard/comparison` | صدى مقابل النظام التقليدي |
| `GET /api/areas` | خلايا التحليل المجمّعة، مع `min_priority` و`cause` و`sort` و`limit` و`offset` |
| `GET /api/areas/{id}` | تفاصيل خلية مع الشرح والأدلة والحدود |
| `GET /api/infrastructure/sites` | المواقع الحقيقية بصيغة GeoJSON |
| `GET /api/infrastructure/sites/{id}` | موقع واحد |
| `GET /api/infrastructure/quality` | تقرير جودة ملف المواقع |
| `GET /api/network/towers` | الأبراج المحاكاة المرتبطة بالمواقع (أرقامها مخفية تحت حد الخصوصية) |
| `GET /api/data-sources` | مصادر البيانات ونوعها وحالتها |
| `GET /api/diagnostics/summary` | توزيع الأسباب حسب الخلية ودقة النموذج وأهمية المؤشرات |
| `POST /api/diagnostics/analyze` | تشخيص مؤشرات خط واحد بالقواعد |
| `GET /api/predictions/churn` | المغادرة حسب درجة التجربة والخلايا الأعلى خطراً |
| `GET /api/predictions/economics` | المحسّن مقابل التعويض الموحّد |
| `GET /api/reports/areas.csv` | تصدير الخلايا |
| `GET /api/reports/infrastructure.csv` | تصدير المواقع |
| `GET /api/customers/silent`، `GET /api/customers/{id}` | مستوى العميل: `403` ما لم يُضبط `SADA_CUSTOMER_LEVEL=true` |

الأخطاء: `503` إذا غابت ملفات البيانات، و`422` إذا نقصت الأعمدة، و`404` لمعرّف غير موجود.
