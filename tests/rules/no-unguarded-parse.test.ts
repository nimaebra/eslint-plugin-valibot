import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

import { noUnguardedParse } from '../../src/rules';

const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

const ns = "import * as v from 'valibot'; ";

ruleTester.run('no-unguarded-parse', noUnguardedParse as never, {
  valid: [
    `${ns}v.parser(Schema); v.parserAsync(Schema); v.safeParser(Schema)(input);`,
    `${ns}const read = v.parser(Schema); try { read(input); } catch (error) { log(error); }`,
    `${ns}const read = v.parserAsync(Schema); try { await read?.(input); } catch {}`,
    `${ns}v.parserAsync(Schema)(input).then(save).catch(handle);`,
    `${ns}const read = v.parserAsync(Schema); read(input).then(save, handle);`,
    `${ns}const read = v.parser(Schema); function f(read) { return read(input); }`,
    `${ns}let read = v.parser(Schema); read = other; read(input);`,
    `${ns}const read = other.parser(Schema); read(input);`,
    {
      code: `${ns}v.parser(Schema)(input);`,
      options: [{ functions: ['parseAsync'] }],
    },
    {
      code: `${ns}v.parserAsync(Schema)(input);`,
      options: [{ functions: ['parse'] }],
    },
    {
      code: `${ns}const read = v.parser(Schema); read(input);`,
      options: [{ allowAtModuleScope: true }],
    },
    {
      code: `${ns}const read = v.parser(Schema); function loader() { return read(input); }`,
      options: [{ allowInFunctions: ['loader'] }],
    },
    {
      code: "import * as v from 'valibot'; const p = v.parseAsync(Schema, input).then(value => value).catch(() => null);",
    },
    {
      code: "import * as v from 'valibot'; const p = v.parseAsync(Schema, input).finally(cleanup).then(value => value).catch(handleError);",
    },
    {
      code: "import * as v from 'valibot'; const p = v.parseAsync(Schema, input).then(value => value).then(undefined, handleError);",
    },
    {
      code: "import * as v from 'valibot'; const p = v.parseAsync(Schema, input)['catch'](handleError);",
    },
    {
      code: "import * as v from 'valibot'; const handler = () => null; const p = v.parseAsync(Schema, input).catch(handler);",
    },
    {
      code: "import * as v from 'valibot'; function run(undefined) { return v.parseAsync(Schema, input).catch(undefined); }",
    },
    {
      code: "import * as v from 'valibot'; async function run() { try { return await v.parseAsync(Schema, input).then(value => value).finally(cleanup); } catch { return null; } }",
    },
    {
      code: "import * as v from 'valibot'; try { function run() { try { return v.parse(Schema, input); } catch { return null; } } } catch { handleError(); }",
    },
    {
      code: "import * as v from 'valibot';\nasync function load(input) {\n  try {\n    return await v.parseAsync(Schema, input);\n  } catch (error) {\n    return null;\n  }\n}",
    },
    {
      code: "import * as v from 'valibot';\nconst promise = v.parseAsync(Schema, input).catch(() => null);",
    },
    {
      code: "import * as v from 'valibot';\nconst promise = v.parseAsync(Schema, input).then((value) => value, () => null);",
    },
    {
      code: "import * as v from 'valibot';\nconst env = v.parse(EnvSchema, process.env);",
      options: [{ allowAtModuleScope: true }],
    },
    {
      code: "import * as v from 'valibot';\nexport async function action({ request }) {\n  const data = v.parse(Schema, await request.json());\n  return data;\n}",
      options: [{ allowInFunctions: ['action'] }],
    },
    {
      code: "import * as v from 'valibot';\nexport const loader = async () => {\n  return items.map((item) => v.parse(Schema, item));\n};",
      options: [{ allowInFunctions: ['loader'] }],
    },
    {
      code: "import * as v from 'valibot';\nconst handlers = {\n  submit(input) {\n    return v.parse(Schema, input);\n  },\n};",
      options: [{ allowInFunctions: ['submit'] }],
    },
    {
      code: "import * as v from 'valibot';\nconst value = v.assert(Schema, input);",
      options: [{ functions: ['parse', 'parseAsync'] }],
    },
    {
      code: "import * as v from 'valibot';\nconst value = v.parseAsync(Schema, input);",
      options: [{ functions: ['parse', 'assert'] }],
    },
    {
      code: "import { parse, string } from 'valibot';\ntry {\n  const value = parse(string(), input);\n  console.log(value);\n} catch (error) {\n  console.error(error);\n}",
    },
    {
      code: "import * as v from 'valibot';\ntry {\n  v.assert(v.string(), input);\n} catch (error) {\n  console.error(error);\n}",
    },
    {
      code: "import { parse } from 'other-library';\nconst value = parse(schema, input);",
    },
  ],
  invalid: [
    {
      code: `${ns}v.parser(Schema)(input);`,
      errors: [
        {
          messageId: 'unguardedParserCall',
          data: { functionName: 'parser(…)', safeFunctionName: 'safeParser' },
        },
      ],
    },
    {
      code: "import { parser as make } from 'jsr:@valibot/valibot'; const read = make(Schema) as Reader; const alias = read; alias(input);",
      languageOptions: { parser: tseslint.parser },
      options: [{ functions: ['parse'] }],
      errors: [
        {
          messageId: 'unguardedParserCall',
          data: { functionName: 'alias', safeFunctionName: 'safeParser' },
        },
      ],
    },
    {
      code: "const { parserAsync: make } = require('valibot'); const read = make(Schema); try { read(input); } catch {}",
      languageOptions: { sourceType: 'commonjs' },
      options: [{ functions: ['parseAsync'] }],
      errors: [
        {
          messageId: 'unguardedParserCall',
          data: { functionName: 'read', safeFunctionName: 'safeParserAsync' },
        },
      ],
    },
    {
      code: `${ns}v.parserAsync(Schema)(input).catch(undefined);`,
      errors: [{ messageId: 'unguardedParserCall' }],
    },
    {
      code: "import * as v from 'valibot'; async function run() { try { return v.parseAsync(Schema, input); } catch { return null; } }",
      errors: [{ messageId: 'unguardedParserCall' }],
    },
    {
      code: "import * as v from 'valibot'; try { const p = v.parseAsync(Schema, input); } catch { handleError(); }",
      errors: [{ messageId: 'unguardedParserCall' }],
    },
    {
      code: "import * as v from 'valibot'; async function run() { try { return v.parseAsync(Schema, input).then(value => value); } catch { return null; } }",
      errors: [{ messageId: 'unguardedParserCall' }],
    },
    {
      code: "import * as v from 'valibot'; const p = v.parseAsync(Schema, input).catch();",
      errors: [{ messageId: 'unguardedParserCall' }],
    },
    {
      code: "import * as v from 'valibot'; const p = v.parseAsync(Schema, input).catch(undefined);",
      errors: [{ messageId: 'unguardedParserCall' }],
    },
    {
      code: "import * as v from 'valibot'; const p = v.parseAsync(Schema, input).catch(null);",
      errors: [{ messageId: 'unguardedParserCall' }],
    },
    {
      code: "import * as v from 'valibot'; const p = v.parseAsync(Schema, input).catch(false);",
      errors: [{ messageId: 'unguardedParserCall' }],
    },
    {
      code: "import * as v from 'valibot'; const handler = undefined; const p = v.parseAsync(Schema, input).catch(handler);",
      errors: [{ messageId: 'unguardedParserCall' }],
    },
    {
      code: "import * as v from 'valibot'; const p = v.parseAsync(Schema, input).then(value => value, undefined);",
      errors: [{ messageId: 'unguardedParserCall' }],
    },
    {
      code: "import * as v from 'valibot'; const p = v.parseAsync(Schema, input).then(value => value, null);",
      errors: [{ messageId: 'unguardedParserCall' }],
    },
    {
      code: "import * as v from 'valibot'; const p = v.parseAsync(Schema, input).then(value => value).catch(undefined);",
      errors: [{ messageId: 'unguardedParserCall' }],
    },
    {
      code: "import * as v from 'valibot'; const p = v.parseAsync(Schema, input).finally(handleError);",
      errors: [{ messageId: 'unguardedParserCall' }],
    },
    {
      code: "import * as v from 'valibot'; try { async function run() { return await v.parseAsync(Schema, input); } } catch { handleError(); }",
      errors: [{ messageId: 'unguardedParserCall' }],
    },
    {
      code: "import * as v from 'valibot'; try { const run = () => v.parse(Schema, input); } catch { handleError(); }",
      errors: [{ messageId: 'unguardedParserCall' }],
    },
    {
      code: "import * as v from 'valibot';\nconst promise = v.parseAsync(Schema, input);",
      errors: [
        {
          messageId: 'unguardedParserCall',
          data: {
            functionName: 'parseAsync',
            safeFunctionName: 'safeParseAsync',
          },
        },
      ],
    },
    {
      code: "import * as v from 'valibot';\nconst promise = v.parseAsync(Schema, input).then((value) => value);",
      errors: [
        {
          messageId: 'unguardedParserCall',
          data: {
            functionName: 'parseAsync',
            safeFunctionName: 'safeParseAsync',
          },
        },
      ],
    },
    {
      code: "import * as v from 'valibot';\ntry {\n  v.parse(Schema, input);\n} finally {\n  cleanup();\n}",
      errors: [
        {
          messageId: 'unguardedParserCall',
          data: { functionName: 'parse', safeFunctionName: 'safeParse' },
        },
      ],
    },
    {
      code: "import * as v from 'valibot';\nfunction validate(input) {\n  return v.parse(Schema, input);\n}",
      options: [{ allowAtModuleScope: true }],
      errors: [
        {
          messageId: 'unguardedParserCall',
          data: { functionName: 'parse', safeFunctionName: 'safeParse' },
        },
      ],
    },
    {
      code: "import * as v from 'valibot';\nfunction helper(input) {\n  return v.parse(Schema, input);\n}",
      options: [{ allowInFunctions: ['action'] }],
      errors: [
        {
          messageId: 'unguardedParserCall',
          data: { functionName: 'parse', safeFunctionName: 'safeParse' },
        },
      ],
    },
    {
      code: "import * as v from 'valibot';\nconst value = v.parse(Schema, input);",
      options: [{ allowInFunctions: ['action'] }],
      errors: [
        {
          messageId: 'unguardedParserCall',
          data: { functionName: 'parse', safeFunctionName: 'safeParse' },
        },
      ],
    },
    {
      code: "import { parse, string } from 'valibot';\nconst value = parse(string(), input);",
      errors: [
        {
          messageId: 'unguardedParserCall',
          data: { functionName: 'parse', safeFunctionName: 'safeParse' },
        },
      ],
    },
    {
      code: "import * as v from 'valibot';\nfunction validate(input) {\n  return v.parse(v.string(), input);\n}",
      errors: [
        {
          messageId: 'unguardedParserCall',
          data: { functionName: 'parse', safeFunctionName: 'safeParse' },
        },
      ],
    },
    {
      code: "const { assert, string } = require('valibot');\nassert(string(), input);",
      languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'script',
      },
      errors: [
        {
          messageId: 'unguardedParserCall',
          data: { functionName: 'assert', safeFunctionName: 'is' },
        },
      ],
    },
  ],
});
