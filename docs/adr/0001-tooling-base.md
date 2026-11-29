# 0001 · Herramientas base del proyecto

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Contexto

La fase 0 monta la base: Vite + React + TypeScript estricto, ESLint con reglas de arquitectura, Prettier, Husky, Vitest y CI. Hacían falta algunos paquetes auxiliares que no aparecen literalmente en la lista de la sección 3 y algunas decisiones menores de configuración.

## Decisión

- **Paquetes auxiliares añadidos**, todos imprescindibles para las herramientas ya elegidas:
  - `@vitest/coverage-v8`: proveedor de cobertura de Vitest, necesario para exigir el 90 %. Alternativa descartada: `@vitest/coverage-istanbul`, más lento y sin ventaja aquí.
  - `jsdom`: entorno DOM para Testing Library en Vitest. Alternativa descartada: `happy-dom`, más rápido pero menos fiel al navegador.
  - `@testing-library/dom` y `@testing-library/jest-dom`: dependencia par de `@testing-library/react` y matchers como `toBeInTheDocument`.
  - `@eslint/js` y `typescript-eslint`: configuraciones base de ESLint para JS y TS.
  - `@types/node`: tipos para `vite.config.ts`.
- **No se añaden** `eslint-config-prettier` ni `globals`: no usamos reglas de estilo de ESLint que choquen con Prettier, y `typescript-eslint` cubre las variables globales.
- **Reglas de arquitectura** con `eslint-plugin-boundaries` v7 (`boundaries/dependencies` con `default: disallow`): cada carpeta de `features/*`, `domain/*`, `infrastructure/*` y `shared/*`, más `schema/`, es un elemento, y desde fuera solo se puede importar su `index.ts`. Además, `no-restricted-imports` impide usar React, TanStack, Dexie, Leaflet o Google en `domain/` y `schema/`.
- **Punto de entrada** en `src/app/main.tsx` (en lugar de `src/main.tsx`) para que todos los archivos de `src/` pertenezcan a un elemento conocido y `boundaries/no-unknown-files` pueda estar activo.
- **ESLint con config en JS** (`eslint.config.js`, comprobado con `// @ts-check`) para no depender de un cargador de TypeScript.
- **TypeScript**: además de `strict`, `noUncheckedIndexedAccess` y `exactOptionalPropertyTypes`, se activan `noImplicitOverride`, `noImplicitReturns`, `verbatimModuleSyntax` y `erasableSyntaxOnly` (sin `enum` ni `namespace`: usaremos uniones de literales).
- **Hook pre-commit**: `lint-staged` (ESLint + Prettier sobre lo modificado), `typecheck` y `test`.
- **CI**: formato, lint, tipos, tests con cobertura y build, con la versión de Node de `.nvmrc`.

## Consecuencias

- Romper la separación por funcionalidades es un error de lint, no una convención.
- Cualquier dependencia nueva se justifica en un ADR o en el resumen de fase.

## Revisión (fase 2)

Se quita `noPropertyAccessFromIndexSignature`: obliga a escribir `styles['card']` en vez de `styles.card` con los CSS Modules de Vite, y `noUncheckedIndexedAccess` ya cubre el riesgo de leer claves que no existen.
