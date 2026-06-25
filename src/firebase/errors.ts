/**
 * Specialized error classes for Firebase operations.
 */

export type SecurityRuleContext = {
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete' | 'write';
  requestResourceData?: any;
};

export class FirestorePermissionError extends Error {
  public context: SecurityRuleContext;

  constructor(context: SecurityRuleContext) {
    super(`FirestoreError: Missing or insufficient permissions at ${context.path}`);
    this.name = 'FirestorePermissionError';
    this.context = context;

    // Build a contextual error message for the dev overlay
    const message = `FirestoreError: Missing or insufficient permissions: The following request was denied by Firestore Security Rules:
{
  "method": "${context.operation}",
  "path": "${context.path}"${context.requestResourceData ? `,\n  "request": ${JSON.stringify(context.requestResourceData, null, 2)}` : ''}
}`;
    this.message = message;
  }
}
