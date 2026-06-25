'use client';

import { useRef } from 'react';
import { Query, DocumentReference, queryEqual, refEqual } from 'firebase/firestore';

/**
 * A specialized hook to memoize Firestore Query or DocumentReference objects.
 * It uses Firestore's built-in comparison functions to prevent
 * infinite re-render loops caused by unstable references.
 */
export function useMemoFirebase<T extends Query<any> | DocumentReference<any> | null>(
  factory: () => T,
  deps: any[]
): T {
  const queryRef = useRef<T>(null as any);
  const depsRef = useRef<any[]>([]);

  // 1. Check if dependencies changed (standard useMemo logic)
  const depsChanged =
    deps.length !== depsRef.current.length ||
    deps.some((dep, i) => dep !== depsRef.current[i]);

  if (depsChanged) {
    const newQuery = factory();
    
    // 2. Even if deps changed, check if the actual Query/DocRef is functionally equal
    let areEqual = false;
    if (!queryRef.current && !newQuery) {
      areEqual = true;
    } else if (queryRef.current && newQuery) {
      try {
        // Try query comparison first, then ref comparison
        areEqual = queryEqual(queryRef.current as Query<any>, newQuery as Query<any>);
      } catch {
        try {
          areEqual = refEqual(queryRef.current as DocumentReference<any>, newQuery as DocumentReference<any>);
        } catch {
          areEqual = false;
        }
      }
    }

    if (!areEqual) {
      queryRef.current = newQuery;
    }
    
    depsRef.current = deps;
  }

  return queryRef.current;
}
