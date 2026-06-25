'use client';
import { EventEmitter } from 'events';

/**
 * A central emitter for Firebase-related errors.
 * Used to surface contextual permission errors to the UI.
 */
export const errorEmitter = new EventEmitter();
