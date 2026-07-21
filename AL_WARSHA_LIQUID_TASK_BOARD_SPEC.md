# Al-Warsha Liquid Task Board

## Updated implementation status

Kanban production workflow is complete above the shared Zustand and localStorage source: persisted ordering, pointer/keyboard drag, combined search and filters, tabbed task editor, Subtasks, dependency-cycle prevention, Tags, employee safeguards, JSON backup, and safe demo loading/removal. Zustand migration version 3 preserves older data.

The next dedicated sprint may add advanced Liquid Gantt dependency arrows, Start/Finish ports, and Liquid Merge redesign. Those items are intentionally outside this Kanban sprint.

## الغرض والحدود

تطبيق UI-only محلي لشاشة الورشة. يعرض مصدر مهام Zustand واحد في Kanban وLiquid Gantt، ويحفظه محلياً في `localStorage`. لا يشمل ERP أو SaaS أو API أو حسابات أو مصادقة أو مزامنة سحابية أو قاعدة بيانات.

## الواجهات

Kanban يصنف المهام عبر حالات الورشة، ويدعم البحث والسحب والتحرير. Liquid Gantt يعرض صفوف الموظفين، أعمدة الوقت، وقطرات مهام شفافة تتمدد وفق البداية والنهاية. الموظف غير النشط مخفي افتراضياً، والمهام غير المسندة في صف مستقل.

## سلوك Gantt

المقياس يدعم ساعات وأياماً وأسابيع وأشهراً. المهمة ذات عدة موظفين تبقى كياناً واحداً وتظهر في كل صف مناسب. تستخدم خوارزمية lanes لتجنب تراكب المهام، وتزيد الصفوف عند التعارض. السحب يحرك البداية والنهاية معاً؛ المقابض تغير المدة. Today وFit All لا يغيران بيانات المهام.

## المظهر الزمني

القطرات تحمل تدرجاً شفافاً ولمعة وملء تقدم زمني منفصل عن نسبة الإنجاز اليدوية. الألوان الموحدة هي: مجدولة، تقترب، قريبة جداً، نشطة، تنتهي قريباً، متأخرة، منجزة، ومؤرشفة. الخمول مشتق من `updatedAt` ويتدرج بعد يوم، ويظهر وسم `خامدة` بعد 7 أيام مع الحفاظ على قابلية القراءة والاختيار.

## نموذج البيانات

Task يحتوي code وعنواناً ووصفاً وحالة وأولوية وتقدم وبداية ونهاية وموظفين ووسوم ومهام فرعية وروابط، إضافة إلى timestamps. يولّد المخزن `TSK-0001` بتسلسل دائم لا يعاد بعد الحذف، ويرحل البيانات القديمة بأمان.

## الحالة الحالية

مطبق: Kanban، Liquid Gantt الأساسي، الموظفون، تعدد الموظفين، التداخل، السحب وتغيير المدة، ألوان الوقت، الخمول، localStorage، بيانات تجريبية اختيارية. المرحلة التالية: واجهة subtasks، ربط dependencies وSVG arrows، استيراد/تصدير JSON، ثم سجل نشاط. هذه العناصر غير منفذة الآن ولا تظهر كأزرار وهمية.
