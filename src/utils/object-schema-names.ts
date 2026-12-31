/** Sync names of the object schemas; async variants share them. */
export const OBJECT_SCHEMA_NAMES = new Set([
  'object',
  'looseObject',
  'strictObject',
  'objectWithRest',
]);

/** Sync names of the methods that derive an object schema from another one. */
export const OBJECT_RESHAPE_NAMES = new Set([
  'pick',
  'omit',
  'partial',
  'required',
]);
