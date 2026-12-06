/**
 * Base URL for every API call. It includes the /api prefix because the
 * backend mounts all controllers under /api (see Phase 1 analysis).
 *
 * Default is the same origin ("/api"): the Vite dev proxy forwards it to
 * Spring Boot in development, and a reverse proxy does the same in production.
 */
const configured = import.meta.env.VITE_API_BASE_URL?.trim();

export const API_BASE_URL = (configured ? configured : '/api').replace(/\/+$/, '');
