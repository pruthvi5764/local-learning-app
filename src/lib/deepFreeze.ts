// Deep Freeze Utility for Step 2A
// ISSUE 4 FIX: Prevents mutation of confirmed analysis reports

/**
 * Recursively freezes an object and all its nested properties
 * Used to ensure confirmed analysis reports cannot be mutated
 */
export function deepFreeze<T>(obj: T): T {
    // Freeze the object itself
    Object.freeze(obj);

    // Recursively freeze all properties
    Object.getOwnPropertyNames(obj).forEach((prop) => {
        const value = (obj as any)[prop];

        // Only freeze objects that aren't already frozen
        if (value && typeof value === 'object' && !Object.isFrozen(value)) {
            deepFreeze(value);
        }
    });

    return obj;
}
