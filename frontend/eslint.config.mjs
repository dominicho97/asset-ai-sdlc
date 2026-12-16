import js from "@eslint/js";
import hooks from "eslint-plugin-react-hooks";
import accessibility from "eslint-plugin-jsx-a11y";
import ts from "typescript-eslint";

export default ts.config(
  { ignores: ["dist/**", "coverage/**"] },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      ...ts.configs.recommended,
      hooks.configs.flat.recommended,
      accessibility.flatConfigs.recommended,
    ],
    rules: { complexity: ["error", 15] },
  },
);
