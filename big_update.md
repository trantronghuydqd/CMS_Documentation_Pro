# 📘 ERP Docs System – Fullstack Blueprint

## 🎯 Mục tiêu hệ thống

Xây dựng hệ thống tài liệu nội bộ cho ERP với trải nghiệm giống sản phẩm thật:

- Sidebar trái: Module → Function
- Content giữa: hướng dẫn chi tiết (markdown + image)
- Sidebar phải: Table of Contents (TOC)
- Có thể tích hợp AI chatbot sau này

---

# 🧠 1. Kiến trúc tổng thể

## Stack

- Next.js (App Router)
- Supabase (Auth + Supabase Postgresql)
- Cloudinary (image)
- React Markdown

---

## Kiến trúc

```
Frontend (Next.js)
    ↓
API Routes (optional)
    ↓
Supabase Postgresql (modules / functions / docs)
    ↓
Cloudinary (images)
```

---

# 🧱 2. Database Design (QUAN TRỌNG)

## 🔹 modules

```ts
{
    id: string;
    name: string;
    slug: string;
    orderIndex: number;
}
```

---

## 🔹 functions

```ts
{
    id: string;
    moduleId: string;
    name: string;
    slug: string;
    orderIndex: number;
}
```

---

## 🔹 docs

```ts
{
    id: string;
    functionId: string;

    title: {
        vi: string;
        en: string;
    }

    slug: {
        vi: string;
        en: string;
    }

    content: {
        vi: string;
        en: string;
    }

    orderIndex: number;
    published: boolean;
}
```

---

# 🗂️ 3. Folder Structure (Next.js)

```
app/
  docs/
    [module]/
      [function]/
        [slug]/
          page.tsx

components/
  Sidebar.tsx
  TOC.tsx
  MarkdownRenderer.tsx

lib/
  Supabase.ts
  queries.ts

scripts/
  seed-erp.mjs
```

---

# 🧩 4. Routing

```
/docs/order-management/confirmed-order-management/confirmed-order
```

---

# 🎨 5. UI Layout

```
| Sidebar (Module) | Content | TOC |
```

---

## 🔹 Sidebar trái

- Hiển thị modules
- Expand → functions
- Click → load docs

---

## 🔹 Content

- Render markdown
- Hiển thị image
- Section rõ ràng

---

## 🔹 TOC bên phải

- Parse từ markdown headings
- Click → scroll tới section

---

# 🔧 6. Markdown Rules

## Heading structure

```md
## Section

### Sub section

#### Step
```

---

## Image

```md
![desc](image_url)
```

---

---

# ⚙️ 7. Core Logic

## 🔹 Extract TOC

```ts
function extractHeadings(content) {
    return content
        .split("\n")
        .filter((line) => line.startsWith("#"))
        .map((line) => ({
            text: line.replace(/^#+\s*/, ""),
            level: line.match(/^#+/)[0].length,
        }));
}
```

---

## 🔹 Scroll to section

```tsx
<a href="#section-id">Go</a>
```

---

## 🔹 Smooth scroll

```css
html {
    scroll-behavior: smooth;
}
```

---

# 🔥 8. Seed Data Strategy

## Step 1: tạo module

- Order Management
- System
- Costing

---

## Step 2: tạo function

- Confirmed Order Management
- Block Order Entry

---

## Step 3: tạo docs

- Nội dung markdown
- Có image

---

# 🤖 9. AI Integration (Future)

## Basic

- Search docs theo keyword
- Trả về content

---

## Advanced

- Embedding + semantic search
- Chatbot nội bộ

---

# 🚀 10. Roadmap

## Phase 1

- Setup DB
- Seed data
- Render docs

---

## Phase 2

- Sidebar module/function
- Routing dynamic

---

## Phase 3

- TOC bên phải
- Scroll sync

---

## Phase 4

- Admin UI
- Upload image

---

## Phase 5

- AI chatbot

---

# 💡 11. Key Insight

❌ Không phải blog CMS
❌ Không phải markdown viewer

✅ Đây là:

> ERP Knowledge System

---

# 🧠 12. Mental Model

```
Module = Domain
Function = Feature
Doc = Guide
```

---

# 🎯 13. Goal cuối

- Nhân viên vào → biết làm việc ngay
- Không cần hỏi người khác
- Docs = Training system

---

# ✅ DONE

Bạn có thể:

- Import file này vào VSCode
- Dùng AI đọc → generate code
- Hoặc làm guideline cho team
