import { useEffect } from 'react';

/** Sets the browser tab title, for example "Sign in | SplitMate". */
export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} | SplitMate`;
  }, [title]);
}
