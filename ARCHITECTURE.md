# Engineering Architecture & Coding Rules (FE + BE)

> **Core Principle:** Maintainable, scalable, reusable, aur strictly modular code. **Kabhi bhi sab kuch ek hi file mein nahi likhna hai.** Har module, layer, aur component ki apni clear responsibility hogi.

---

## 1. Backend Architecture (`Backend/src/`) — Node.js + Express + TypeScript + Prisma + PostgreSQL

### Recommended Folder Structure
```text
Backend/
├── prisma/
│   └── schema.prisma          # Database models, relations, indexes (with tenantId)
├── src/
│   ├── config/
│   │   ├── env.ts             # Zod-validated environment variables
│   │   └── db.ts              # Singleton PrismaClient instance
│   ├── middlewares/
│   │   ├── auth.middleware.ts # JWT verify -> attaches req.user & req.tenantId
│   │   ├── role.middleware.ts # RBAC guard (OWNER, MANAGER, TRAINER)
│   │   ├── validate.middleware.ts # Zod request validation
│   │   └── error.middleware.ts    # Centralized global error handler
│   ├── modules/               # Feature-based modular folders
│   │   ├── auth/
│   │   │   ├── auth.routes.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   └── auth.schema.ts
│   │   ├── members/
│   │   │   ├── members.routes.ts
│   │   │   ├── members.controller.ts
│   │   │   ├── members.service.ts
│   │   │   ├── members.schema.ts
│   │   │   └── members.types.ts
│   │   ├── plans/
│   │   ├── payments/
│   │   └── attendance/
│   ├── utils/
│   │   ├── apiError.ts        # Custom AppError class
│   │   ├── apiResponse.ts     # Consistent JSON response helper
│   │   └── asyncHandler.ts    # Async route wrapper
│   ├── app.ts                 # Express app setup, middlewares, route mounting
│   └── server.ts              # Server bootstrap & graceful shutdown
├── .env.example
├── package.json
└── tsconfig.json
```

### Backend Rules (Strict)
1. **Layered Separation:**
   - `*.routes.ts`: Sirf route paths, middlewares, aur controller mapping.
   - `*.controller.ts`: Sirf `req` parse karna, service call karna, aur `res` bhejna. **Yahan business logic ya DB query nahi likhni.**
   - `*.service.ts`: Saari business logic aur Prisma DB queries yahan hongi.
   - `*.schema.ts`: Zod validation schemas (body, query, params).
2. **Multi-Tenant Safety (Non-Negotiable):**
   - Har protected route `authMiddleware` se pass hoga jo `req.tenantId` attach karega.
   - Har service query mein `tenantId` **explicitly** filter karna hai (`where: { tenantId, ... }`). Kabhi bhi `tenantId` client body se trust mat karo — sirf JWT se lo.
3. **File Size & Reusability:**
   - Ek file ~150–200 lines se badi ho to chhote helpers/sub-services mein split karo.
   - Duplicate logic ko `src/utils/` mein extract karo.
4. **No Raw Errors:** Har error `AppError` ke through throw ho aur `error.middleware.ts` mein handle ho.

---

## 2. Frontend Architecture (`Frontend/src/`) — React 19 + TypeScript + Vite + shadcn/ui + React Query + React Final Form

### Recommended Folder Structure
```text
Frontend/src/
├── components/
│   ├── ui/                    # shadcn/ui primitives (Button, Input, Label, etc.)
│   ├── shared/                # Reusable app-wide components (FormInput, DataTable, PageHeader, ConfirmDialog)
│   ├── Layout.tsx             # Responsive Sidebar + Outlet shell
│   └── theme-provider.tsx     # Light/Dark mode provider
├── features/                  # Feature-based modules (scales cleanly)
│   ├── auth/
│   │   ├── api/               # API functions (loginApi, signupApi)
│   │   ├── hooks/             # React Query hooks (useLogin, useCurrentUser)
│   │   ├── components/        # LoginForm, SignupForm
│   │   └── types.ts
│   ├── members/
│   │   ├── api/               # membersApi.ts
│   │   ├── hooks/             # useMembers.ts, useCreateMember.ts
│   │   ├── components/        # MemberForm.tsx, MemberTable.tsx, MemberStatusBadge.tsx
│   │   └── types.ts
│   ├── plans/
│   └── dashboard/
├── lib/
│   ├── apiClient.ts           # Centralized fetch/axios instance (baseURL + Auth token + error interceptor)
│   └── utils.ts               # cn() and small pure helpers
├── pages/                     # Thin route-level pages (compose feature components only)
├── router/
│   └── index.tsx              # All app routes
├── App.tsx                    # Providers (QueryClientProvider, ThemeProvider, RouterProvider)
└── main.tsx
```

### Frontend Rules (Strict)
1. **Pages Must Stay Thin:** `src/pages/*` mein sirf layout composition aur feature components render karo. Direct `fetch()` ya 200-line forms pages mein mat likho.
2. **Feature-First Modularity:** Har domain (`members`, `plans`, `attendance`, `payments`) ka apna `features/<name>/` folder hoga jisme uske `api/`, `hooks/`, `components/`, aur `types.ts` honge.
3. **Reusable Form Components:** `react-final-form` ke liye `components/shared/` mein reusable field wrappers (jaise `FormInput`, `FormSelect`) banao taaki har form mein `<Field>` + `<Label>` + error message repeat na ho.
4. **Data Fetching Only via React Query:** Component ke andar direct `useEffect` + `fetch` nahi karna — hamesha `features/<name>/hooks/` mein `useQuery` / `useMutation` hooks banao.
5. **Strict TypeScript:** `any` avoid karo; har API request/response aur form values ke liye proper types define karo.
