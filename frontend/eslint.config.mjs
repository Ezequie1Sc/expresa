import parser from '@typescript-eslint/parser';
export default [{files:['src/**/*.ts','scripts/*.mjs'],languageOptions:{parser},rules:{'no-debugger':'error','no-dupe-else-if':'error','no-duplicate-case':'error','no-fallthrough':'error','no-unreachable':'error','use-isnan':'error'}}];
