// ES2026 adds the reviver context and JSON.rawJSON together. Older libraries pass two arguments.
export type ReviverContext = "rawJSON" extends keyof JSON ? [context: { source?: string }] : []

// lib.es2026.json.d.ts augments the global JSON interface from a module. A script declaration
// would come after its overload in resolution order, so JSON.parse would still return any.
declare global {
  interface JSON {
    /**
     * Converts a JavaScript Object Notation (JSON) string into an object.
     *
     * @param text A valid JSON string.
     * @param reviver A function that transforms the results. This function is called for each
     *   member of the object. If a member contains nested objects, the nested objects are
     *   transformed before the parent object is.
     */
    parse(
      text: string,
      reviver?: (this: unknown, key: string, value: unknown, ...context: ReviverContext) => unknown
    ): unknown
    // A reviver that annotates `this` or `value` does not match the overload above. This overload
    // takes it, so the call does not fall through to the library overload that returns `any`.
    parse(
      text: string,
      reviver: (this: never, key: string, value: never, ...context: ReviverContext) => unknown
    ): unknown
  }
}
