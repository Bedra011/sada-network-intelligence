# عقد البيانات

## data/real/infrastructure/riyadh-communication-towers.csv (حقيقي)

ملف المواقع من OpenStreetMap. الأعمدة المستخدمة: `latitude, longitude, structure (Tower|Mast), name, district, osm_company, tower_owner, ownership_status, services, osm_id, osm_url, coordinate_source, coordinate_review_notes, asset_type_review`.

- `ownership_status` غير موثّق في أغلب السجلات، والواجهة تعرضه كذلك.
- المواقع التي فيها `asset_type_review` (احتمال عمود كهرباء) أو بلا صلاحية للاتصال المتنقل تُستبعد من المحاكاة.
- المسار قابل للتغيير بـ `SADA_INFRASTRUCTURE_PATH`.

## customers.csv

| العمود | النوع | المعنى |
|---|---|---|
| customer_id | int | معرّف مجهّل |
| lat, lon | float | الموقع التقريبي |
| tower_id | int | البرج الخادم، يطابق `towers.csv` |
| area_id | int | خلية التحليل، يطابق `areas.csv` |
| drop_pct, fail_pct | float | انقطاع المكالمات وفشل البيانات % |
| throughput_mbps, latency_ms, rsrp_dbm | float | السرعة والتأخر والإشارة |
| incidents | int | الحوادث في الفترة |
| peak_ratio | 0–1 | نسبة الأعطال في الذروة |
| peak_sensitivity | float | تأثر العميل بالذروة |
| cap_throttled | 0/1 | خفض السرعة بعد سقف الباقة |
| device_age_years, tenure_months, arpu | float | الجهاز ومدة الاشتراك والإيراد الشهري |
| complaints | int | الشكاوى |
| churned | 0/1 | غادر لاحقاً |
| got_offer | 0/1 | اختياري |

## towers.csv

`tower_id, site_id, lat, lon, structure, load` حيث `site_id` يربط البرج المحاكى بالموقع الحقيقي، و`load` بين 0 و1.

## areas.csv

`area_id, name, lat, lon, cell_deg, osm_hint` خلايا شبكية بحجم `cell_deg` درجة (0.05 ≈ 5 كم). `osm_hint` اسم أقرب منطقة في OSM للتوضيح فقط. لا تُستخدم حدود أحياء رسمية لأنها غير متاحة في المشروع.

## labels.csv (اختياري)

`customer_id, harmed, cause` حيث `cause` من 0 إلى 3. في البيانات الحقيقية يُستخرج من تذاكر الفنيين المغلقة.
