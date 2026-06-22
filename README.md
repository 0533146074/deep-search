# Deep Search — חיפוש מתקדם

## תיאור כללי

Deep Search הוא כלי Proof of Concept לביצוע שאילתות דינמיות על נתוני אוכלוסייה, תעסוקה וחינוך — בסגנון נתוני הלשכה המרכזית לסטטיסטיקה (למ"ס).

המערכת מאפשרת:
- **בניית שאילתה מובנית** — בחירת מדד, ממדים לקיבוץ, סינונים, טווח שנים ואגרגציה
- **שמירת שאילתות** — שמירה וטעינה מחדש של שאילתות לשימוש חוזר
- **חיפוש חופשי בטקסט** — הקלדת שאילתה בעברית או אנגלית (מנוע NLP מבוסס כללים, mock ל-LLM)
- **הצגת תוצאות** — טבלה דינמית וגרף עמודות SVG

---

## הוראות הרצה

### 1. הרצת בסיס הנתונים

ודאו ש-Docker Desktop פועל, ואז מתיקיית הפרויקט:

```bash
docker compose up -d
docker compose ps   # ודאו שהקונטיינר deep-search-db במצב running
```

### 2. טעינת הסכמה ונתוני הדגמה

```bash
docker cp db/init.sql deep-search-db:/tmp/init.sql
docker exec -it deep-search-db psql -U deep_search -d deep_search -f /tmp/init.sql
```

> **חשוב:** אין להשתמש ב-pipe דרך PowerShell (כגון `Get-Content init.sql | docker exec ...`) — הדבר משבש את קידוד התווים של הטקסט העברי בנתוני ה-seed. השימוש ב-`docker cp` ולאחריו `-f` עוקף את הבעיה.

### 3. הרצת השרת (Backend)

```bash
cd backend
py -m pip install -e .
py -m uvicorn app.main:app --reload
```

### 4. הרצת הלקוח (Frontend)

```bash
cd frontend
npm install
npm start
```

### 5. כתובות

| שירות | כתובת |
|-------|-------|
| Frontend | http://localhost:4200 |
| Backend API docs (Swagger) | http://localhost:8000/docs |

---

## הסבר ארכיטקטוני

### Backend — שכבות

```
Router  →  Service  →  Repository  →  PostgreSQL
```

- **Routers** — גבול ה-HTTP. מקבלים בקשות, מעבירים ל-Service, מחזירים תגובות. ללא לוגיקה עסקית.
- **Services** — לוגיקה עסקית. `QueryService` בונה שאילתות דינמיות, מוודא תקינות שדות, מפענח אגרגציה (מהבקשה או מ-`metric_metadata`).
- **Repositories** — גישה לנתונים. בונים ומריצים שאילתות SQLAlchemy, מחזירים תוצאות גולמיות ל-Service.

### מודל נתונים — טבלה צרה (Long/Narrow)

הטבלה `population_records` מחזיקה עמודות ממדים (`year`, `city`, `age_group`, `gender`, `sector`) + עמודת `metric` (שם המדד) + עמודת `value` (הערך). עיצוב זה מאפשר למנוע השאילתות לטפל בכל מדד באופן אחיד — הוספת מדד חדש = הוספת שורות, לא שינוי סכמה.

`metric_metadata` מגדירה אילו מדדים קיימים, את שם התצוגה שלהם, ואת אופן האגרגציה ברירת המחדל (שניתן לדרוס per-query).

### צינור שאילתות משותף

כל שלושת נתיבי הקלט — בניית שאילתה ידנית, הרצה מחדש של שאילתה שמורה, וחיפוש חופשי — מתכנסים לאותו צינור ביצוע:

```
Query Builder  ─┐
Saved Query    ─┤──→  QueryRequest  ──→  QueryService.execute()  ──→  QueryResponse
Free-Text NLP  ─┘
```

בצד הלקוח, כל הנתיבים כותבים לאותו `QueryStateService.result` signal — כך `results-table` ו-`results-chart` מתעדכנים אוטומטית ללא קשר למקור השאילתה.

### NLP — ממשק להחלפה

`NlpService` מקבל `BaseQueryParser` (abstract class) ב-constructor. ברירת המחדל היא `RuleBasedQueryParser` — מנוע כללים שמפענח regex וביטויי מפתח בעברית ואנגלית. ניתן להחליף ב-parser מבוסס LLM (כגון Claude API) ללא שינוי בקוד הקורא.

---

## בחירות טכנולוגיות ונימוקים

| בחירה | נימוק |
|-------|-------|
| **PostgreSQL** (במקום SQLite) | היכרות המפתח, ותואם להעדפת GCP/SaaS של המטלה (Cloud SQL for PostgreSQL) |
| **Angular 20** (ולא 22 העדכנית) | גרסת LTS — יציבות על פני bleeding-edge בפרויקט מוגבל בזמן |
| **Angular Material** | ליטוש ויזואלי להדגמה, עם תמיכה מלאה ב-RTL: `dir="rtl"` על `<html>` (כיוון טקסט ברמת הדפדפן), `BidiModule` מ-`@angular/cdk/bidi` עם `dir="rtl"` על ה-root component (מספק ל-Material Directionality service עוגן מפורש כך שרכיבי overlay כמו תפריטי mat-select יורשים RTL נכון), ופונט Heebo כפונט יחיד ב-`mat.theme()` typography |
| **ערכי תוכן בעברית** בעמודות הנתונים | הנתונים האמיתיים הם בעברית. שמירת הערכים בעברית מפשטת את התאמת ה-NLP, תוך שמירה על מזהי קוד באנגלית (שמות עמודות, `metric_key`, קוד) |
| **NLP rule-based mock** מאחורי `BaseQueryParser` | מספיק להדגמת הקונספט, עם אפשרות החלפה ב-LLM אמיתי בשינוי שורה אחת (`NlpService(db, parser=ClaudeParser())`) |

---

## מבנה הפרויקט

```
deep-search/
├── docker-compose.yml              # PostgreSQL 16, persistent volume
├── db/
│   └── init.sql                    # סכמה + נתוני seed (31 שורות)
├── backend/
│   ├── pyproject.toml
│   └── app/
│       ├── main.py                 # FastAPI app factory, CORS, error handlers
│       ├── config.py               # הגדרות (DB URL) via pydantic-settings
│       ├── database.py             # SQLAlchemy engine + get_db dependency
│       ├── models/                 # ORM models — population_record, saved_query, metric_metadata
│       ├── schemas/                # Pydantic request/response — query, saved_query, nlp
│       ├── routers/                # HTTP endpoints — queries, saved_queries, nlp, health
│       ├── services/               # לוגיקה עסקית — query_service, saved_query_service, nlp_service
│       │   └── parsers/            # NLP parsers — base (abstract), rule_based
│       └── repositories/           # גישה לנתונים — query_repository, saved_query_repository
├── frontend/
│   ├── angular.json                # Angular 20 + Material azure-blue theme
│   ├── proxy.conf.json             # dev proxy: /api → localhost:8000
│   └── src/app/
│       ├── app.ts                  # root component — layout grid, RTL via BidiModule + dir="rtl"
│       ├── app.config.ts           # providers — HttpClient, animations
│       ├── models/                 # TypeScript interfaces + shared Hebrew label maps
│       ├── services/               # query-api, saved-query-api, query-state (signals)
│       └── components/
│           ├── query-builder/      # טופס בניית שאילתה — Material form fields
│           ├── results-table/      # mat-table דינמי עם כותרת מפורטת
│           ├── results-chart/      # גרף עמודות SVG (ללא ספרייה חיצונית)
│           ├── saved-queries-list/ # רשימת שאילתות שמורות + שמירה/הרצה
│           └── free-text-search/   # חיפוש חופשי → NLP endpoint → אותו צינור תוצאות
```

---

## הנחות עבודה ומגבלות (Known Limitations)

- **NLP — קיבוץ יחיד:** המנוע מזהה ביטוי "לפי X" בודד בכל שאילתה. ביטויים מחוברים ב-"ו" (כגון "לפי עיר וגיל") אינם מפורקים במלואם — מגבלה ידועה של גישת regex, שתיפתר טבעית עם LLM אמיתי.
- **כיסוי חלקי בנתוני seed:** לא כל צירוף של עיר × קבוצת גיל × שנה × ענף קיים בנתונים (31 שורות הדגמה). שאילתות מפורטות עלולות להחזיר תוצאות דלות — זוהי מגבלת נתוני הדגמה, לא באג במנוע השאילתות.
- **גרף SVG פשוט:** `results-chart` מרנדר גרף עמודות בסיסי ב-SVG טהור, ללא ספריית charting. מספיק להדגמת PoC.

---

## רעיונות לעבודה עתידית (Future Work)

- **החלפת ה-NLP ב-LLM אמיתי** — מימוש `BaseQueryParser` עם Claude API במקום מנוע הכללים; יפתור את מגבלת הקיבוץ המרובה ויתמוך בניסוחים טבעיים הרבה יותר, ללא שינוי ב-`NlpService` או בקוד הקורא
- **CRUD מלא לשאילתות שמורות** — כרגע נתמכים Create, List, Run בלבד; חסרים Update ו-Delete
- **NLP עם קיבוץ מרובה** — תמיכה בביטויים כמו "לפי עיר וגיל" (פירוק "ו" למספר ממדים)
- **אימות והרשאות** — אין כרגע מנגנון login; נדרש לפריסה אמיתית בסביבת למ"ס
- **ספריית charting** — החלפת גרף ה-SVG הידני ב-Chart.js/ngx-charts לויזואליזציות עשירות יותר (קווים למגמות שנתיות, עוגות, וכו׳)
- **Pagination** — עימוד לטבלת תוצאות ולרשימת שאילתות שמורות; מספיק בסקלה הנוכחית, הכרחי עם נתוני למ"ס אמיתיים
- **בדיקות אוטומטיות** — תיקיית `tests/` קיימת אך ריקה; בדיקות יחידה ל-`QueryService` ול-NLP parser יהיו התוספת בעלת הערך הגבוה ביותר

---

## DevOps — תיאור (לא מומש)

### סביבות

| סביבה | תיאור |
|-------|-------|
| **DEV** | Docker Compose מקומי (כפי שמורץ כאן) |
| **TEST** | פרויקט GCP נפרד, עם נתוני seed לבדיקות |
| **PROD** | פרויקט GCP נפרד, הרשאות IAM מוגבלות |

### ארכיטקטורת GCP מתוכננת

```
                    ┌─────────────────┐
  Users  ──────────→│  Cloud CDN /    │
                    │  Firebase Hosting│  ← frontend static build
                    └────────┬────────┘
                             │ /api
                    ┌────────▼────────┐
                    │   Cloud Run     │  ← backend container, autoscaling
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │  Cloud SQL      │  ← PostgreSQL, private IP
                    │  (PostgreSQL)   │
                    └─────────────────┘
```

### CI/CD — GitHub Actions

- **On PR:** lint + tests
- **On merge to main:** build → deploy backend to Cloud Run, deploy frontend to Cloud Storage / Firebase Hosting
- Workflows נפרדים לכל סביבה (TEST / PROD)

> **הערה:** בפועל המערכת הורצה מקומית באמצעות Docker Compose בשל מגבלות זמן. התיאור לעיל מייצג את הנתיב המתוכנן לייצור.

---

## קובץ SQL

הקובץ `db/init.sql` מכיל את הסכמה המלאה (3 טבלאות + אינדקסים + אילוץ UNIQUE) ואת נתוני ה-seed (3 מדדים, 31 שורות נתונים). הוא נטען במסגרת הוראות ההרצה בסעיף 2 לעיל.