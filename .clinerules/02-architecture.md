# Архитектура

## Структура папок
- `src/components/` — переиспользуемые UI-компоненты (папки в PascalCase).
- `src/hooks/` — кастомные хуки (`use{Name}.ts`).
- `src/services/` — API-слой; все вызовы только через `apiClient`.
- `src/utils/` — чистые утилиты.
- `src/types/` — общие TypeScript-типы.

## Управление состоянием
- Серверное состояние → TanStack Query.
- Клиентское состояние → Zustand или `useState`.
- Состояние форм → React Hook Form + Zod.
- Состояние URL → `useSearchParams`.

## API-слой
- Никогда не используй `fetch` напрямую. Только предоставленный экземпляр Axios.
- Все API-вызовы идут через `services/api.ts`.
- Ошибки перехватывай и показывай toast через `useToast`.