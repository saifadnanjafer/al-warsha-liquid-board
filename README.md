# Al-Warsha Liquid Board

## Kanban production workflow

The Kanban board is now the daily-work surface for the workshop. It supports persisted ordering inside and across columns, keyboard/pointer dragging, duplicate tasks, compact or comfortable cards, combined search and filters, status jump, archived visibility, and active filter chips.

The task editor is split into Basics, Time & Team, Subtasks, and Dependencies. It validates dates, progress, parent relationships, duplicate links, and dependency cycles. Parent progress is recalculated from child progress, and deleting a parent safely orphans its children.

Settings include employee activation/addition/deletion safeguards, tag management, demo loading/removal, and JSON backup export/import. Backups use schema `al-warsha-liquid-board` version `1`; persisted application data migrates to Zustand version `3` without dropping older tasks.

The Liquid Gantt consumes the same task store and remains compatible with hours/days/weeks/months, overlap lanes, task resizing, unassigned work, and the centered current-time line.

## Verification

```bash
npm install
npm run lint
npm run test:run
npm run build
```

The production Kanban sprint has 11 automated tests covering filtering, dependencies, backup validation, ordering, duplication, tags, employee protection, and demo safety.

واجهة محلية خفيفة لإدارة أعمال الورشة بصيغتين متصلتين من البيانات نفسها: لوحة Kanban ومخطط Liquid Gantt. لا يوجد خادم أو حسابات أو قاعدة بيانات خارجية.

## التشغيل

```bash
npm install
npm run dev
npm run build
npm run lint
npm run test:run
```

تُحفظ المهام والإعدادات في `localStorage` داخل المتصفح تحت المفتاح `al-warsha-liquid-board-v1`؛ لا يرفع التطبيق أي بيانات.

## المنفذ حالياً

- Kanban عربي RTL مع السحب بين الحالات، البحث، والمحرر المحلي.
- Liquid Gantt حسب الموظفين مع مقياس ساعات/أيام/أسابيع/أشهر، صف غير مسندة، حالات التداخل، والسحب وتغيير المدة.
- ألوان الوقت والخمول المشتركة بين العرضين، والمهام متعددة الموظفين.
- بيانات تجريبية اختيارية من الإعدادات فقط.

## القيود الحالية

الروابط بين المهام، واجهة المهام الفرعية، واستيراد/تصدير JSON هي مراحل لاحقة. البيانات محلية لجهاز ومتصفح واحد.

## البنية

- `src/store`: Zustand والاستمرارية والترحيل.
- `src/features/kanban`: اللوحة والمحرر.
- `src/features/gantt`: المخطط والحسابات الزمنية.
- `src/utils`: حالة التوقيت والخمول.

الفرع النشط لهذه النسخة: `codex/liquid-gantt-core`، من `codex/al-warsha-liquid-board`.
